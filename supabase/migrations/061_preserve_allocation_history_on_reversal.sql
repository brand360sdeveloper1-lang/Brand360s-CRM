-- ==============================================================================
-- BRAND360s CRM — Migration 061: Preserve Allocation History on Payment Reversal
-- ==============================================================================
-- Updates public.reverse_payment_transaction(p_payment_id, p_reason) so that:
-- 1. Historical rows in installment_payment_allocations and invoice_payment_allocations
--    are PRESERVED (never deleted) for full financial auditability.
-- 2. Affected invoices and payment_schedules are recalculated atomically using
--    only valid non-reversed payments ('Verified', 'Completed', 'Received', 'Approved').
-- 3. Existing paid_date is preserved when an installment remains 'Paid in full'.
-- 4. Original RPC JSONB response fields are preserved.

CREATE OR REPLACE FUNCTION public.reverse_payment_transaction(
  p_payment_id UUID,
  p_reason TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID;
  v_is_admin BOOLEAN := false;
  v_payment RECORD;
  v_today DATE := CURRENT_DATE;
  v_inv_id UUID;
  v_inst_id UUID;
  v_inv_total NUMERIC;
  v_inv_due DATE;
  v_inv_paid NUMERIC;
  v_inv_balance NUMERIC;
  v_inv_status TEXT;
  v_inst_amount NUMERIC;
  v_inst_due DATE;
  v_inst_status TEXT;
  v_inst_paid_date DATE;
  v_inst_paid NUMERIC;
  v_new_inst_status TEXT;
  v_reversed_allocations INTEGER := 0;
  v_total_unallocated NUMERIC := 0;
BEGIN
  -- 1. Authentication check
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Authentication required.');
  END IF;

  -- 2. Lock & fetch payment
  SELECT * INTO v_payment
  FROM public.payments
  WHERE id = p_payment_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Payment transaction not found.');
  END IF;

  -- 3. Authorization check: active Admin, assigned_salesperson, or client created_by
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = v_user_id
      AND LOWER(role) = 'admin'
      AND is_active = true
  ) INTO v_is_admin;

  IF NOT v_is_admin THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.clients c
      WHERE c.id = v_payment.client_id
        AND (c.assigned_salesperson = v_user_id OR c.created_by = v_user_id)
    ) THEN
      RETURN jsonb_build_object('success', false, 'error', 'Permission denied: You are not authorized to reverse this payment transaction.');
    END IF;
  END IF;

  IF p_reason IS NULL OR BTRIM(p_reason) = '' THEN
    RETURN jsonb_build_object('success', false, 'error', 'A clear reversal reason is required.');
  END IF;

  -- 4. Idempotency: prevent reversing an already reversed payment
  IF v_payment.status = 'Reversed' THEN
    RETURN jsonb_build_object('success', false, 'error', 'This payment has already been reversed.');
  END IF;

  -- Lock all allocation rows for this payment in deterministic order before mutating
  PERFORM 1
  FROM public.invoice_payment_allocations
  WHERE payment_id = p_payment_id
  ORDER BY id
  FOR UPDATE;

  PERFORM 1
  FROM public.installment_payment_allocations
  WHERE payment_id = p_payment_id
  ORDER BY id
  FOR UPDATE;

  -- Capture reversed allocation metrics before marking reversed
  SELECT
    COUNT(*)::INTEGER,
    GREATEST(
      0,
      COALESCE(v_payment.amount, 0) -
      COALESCE(SUM(allocated_amount), 0)
    )
  INTO v_reversed_allocations, v_total_unallocated
  FROM public.invoice_payment_allocations
  WHERE payment_id = p_payment_id;

  -- 5. Mark payment as Reversed (preserving all allocation history)
  UPDATE public.payments
  SET
    status = 'Reversed',
    reversal_reason = BTRIM(p_reason),
    reversed_at = NOW(),
    reversed_by = v_user_id,
    updated_at = NOW(),
    updated_by = v_user_id
  WHERE id = p_payment_id;

  -- 6. Recalculate affected invoices from valid (non-reversed) allocations
  FOR v_inv_id IN
    SELECT DISTINCT invoice_id
    FROM public.invoice_payment_allocations
    WHERE payment_id = p_payment_id
    ORDER BY invoice_id
  LOOP
    SELECT total_amount, due_date INTO v_inv_total, v_inv_due
    FROM public.invoices
    WHERE id = v_inv_id
    FOR UPDATE;

    IF FOUND THEN
      SELECT COALESCE(SUM(ipa.allocated_amount), 0) INTO v_inv_paid
      FROM public.invoice_payment_allocations ipa
      JOIN public.payments p ON p.id = ipa.payment_id
      WHERE ipa.invoice_id = v_inv_id
        AND p.status IN ('Verified', 'Completed', 'Received', 'Approved');

      v_inv_balance := GREATEST(0, COALESCE(v_inv_total, 0) - v_inv_paid);

      IF v_inv_balance <= 0 AND COALESCE(v_inv_total, 0) > 0 THEN
        v_inv_status := 'Paid';
      ELSIF v_inv_paid > 0 THEN
        v_inv_status := CASE WHEN v_inv_due < v_today THEN 'Overdue' ELSE 'Partially Paid' END;
      ELSE
        v_inv_status := CASE WHEN v_inv_due < v_today THEN 'Overdue' ELSE 'Unpaid' END;
      END IF;

      UPDATE public.invoices
      SET
        amount_paid = v_inv_paid,
        balance_due = v_inv_balance,
        status = v_inv_status,
        updated_at = NOW()
      WHERE id = v_inv_id;
    END IF;
  END LOOP;

  -- 7. Recalculate affected installment schedules from valid (non-reversed) allocations
  FOR v_inst_id IN
    SELECT DISTINCT installment_id
    FROM public.installment_payment_allocations
    WHERE payment_id = p_payment_id
    ORDER BY installment_id
  LOOP
    SELECT amount, due_date, status, paid_date
    INTO v_inst_amount, v_inst_due, v_inst_status, v_inst_paid_date
    FROM public.payment_schedules
    WHERE id = v_inst_id
    FOR UPDATE;

    IF FOUND AND COALESCE(v_inst_status, '') <> 'Cancelled' THEN
      SELECT COALESCE(SUM(ia.allocated_amount), 0) INTO v_inst_paid
      FROM public.installment_payment_allocations ia
      JOIN public.payments p ON p.id = ia.payment_id
      WHERE ia.installment_id = v_inst_id
        AND p.status IN ('Verified', 'Completed', 'Received', 'Approved');

      IF v_inst_paid >= COALESCE(v_inst_amount, 0) AND COALESCE(v_inst_amount, 0) > 0 THEN
        v_new_inst_status := 'Paid in full';
      ELSIF v_inst_paid > 0 THEN
        v_new_inst_status := CASE WHEN v_inst_due < v_today THEN 'Overdue' ELSE 'Partially Paid' END;
      ELSIF v_inst_due < v_today THEN
        v_new_inst_status := 'Overdue';
      ELSE
        v_new_inst_status := 'Pending';
      END IF;

      UPDATE public.payment_schedules
      SET
        amount_paid = v_inst_paid,
        status = v_new_inst_status,
        paid_date = CASE WHEN v_new_inst_status = 'Paid in full' THEN v_inst_paid_date ELSE NULL END,
        updated_at = NOW()
      WHERE id = v_inst_id;
    END IF;
  END LOOP;

  -- 8. Touch client record for cache invalidation
  UPDATE public.clients
  SET updated_at = NOW()
  WHERE id = v_payment.client_id;

  RETURN jsonb_build_object(
    'success', true,
    'payment_id', p_payment_id,
    'reversed_allocations_count', v_reversed_allocations,
    'total_unallocated_amount', v_total_unallocated,
    'status', 'Reversed'
  );
END;
$$;

NOTIFY pgrst, 'reload schema';
