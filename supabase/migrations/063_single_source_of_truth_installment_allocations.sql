-- ==============================================================================
-- BRAND360s CRM — Migration 063: Single-Source-of-Truth Installment Allocations
-- ==============================================================================
-- 1. public.recalculate_installment_status(p_installment_id UUID) is the SOLE
--    authoritative writer of payment_schedules.amount_paid, deriving it strictly
--    from installment_payment_allocations joined with valid payments:
--    ('Verified', 'Completed', 'Received', 'Approved').
-- 2. public.record_client_payment() no longer directly increments amount_paid;
--    it inserts into installment_payment_allocations (idempotently) and calls
--    recalculate_installment_status().
--
-- Note: Before adding UNIQUE (installment_id, payment_id) on
-- installment_payment_allocations, run:
--   SELECT installment_id, payment_id, COUNT(*)
--   FROM public.installment_payment_allocations
--   GROUP BY installment_id, payment_id HAVING COUNT(*) > 1;

CREATE OR REPLACE FUNCTION public.recalculate_installment_status(
  p_installment_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_inst RECORD;
  v_valid_paid NUMERIC := 0;
  v_new_status TEXT;
  v_today DATE := CURRENT_DATE;
BEGIN
  SELECT id, amount, due_date, status, paid_date
  INTO v_inst
  FROM public.payment_schedules
  WHERE id = p_installment_id
  FOR UPDATE;

  IF NOT FOUND OR COALESCE(v_inst.status, '') = 'Cancelled' THEN
    RETURN;
  END IF;

  SELECT COALESCE(SUM(ia.allocated_amount), 0)
  INTO v_valid_paid
  FROM public.installment_payment_allocations ia
  JOIN public.payments p ON p.id = ia.payment_id
  WHERE ia.installment_id = p_installment_id
    AND p.status IN ('Verified', 'Completed', 'Received', 'Approved');

  IF v_valid_paid >= COALESCE(v_inst.amount, 0) AND COALESCE(v_inst.amount, 0) > 0 THEN
    v_new_status := 'Paid in full';
  ELSIF v_valid_paid > 0 THEN
    v_new_status := CASE WHEN v_inst.due_date < v_today THEN 'Overdue' ELSE 'Partially Paid' END;
  ELSIF v_inst.due_date < v_today THEN
    v_new_status := 'Overdue';
  ELSE
    v_new_status := 'Pending';
  END IF;

  UPDATE public.payment_schedules
  SET
    amount_paid = v_valid_paid,
    status = v_new_status,
    paid_date = CASE
      WHEN v_new_status = 'Paid in full' THEN COALESCE(v_inst.paid_date, v_today)
      ELSE NULL
    END,
    updated_at = NOW()
  WHERE id = p_installment_id;
END;
$$;

-- Update record_client_payment to use installment_payment_allocations + recalculate_installment_status
CREATE OR REPLACE FUNCTION public.record_client_payment(
  p_client_id UUID,
  p_amount NUMERIC,
  p_payment_date DATE,
  p_payment_method TEXT,
  p_transaction_ref TEXT DEFAULT NULL,
  p_notes TEXT DEFAULT NULL,
  p_status TEXT DEFAULT 'Verified',
  p_installment_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID;
  v_is_admin BOOLEAN := false;
  v_client RECORD;
  v_remaining_receivable NUMERIC := 0;
  v_payment_id UUID;
  v_payment_status TEXT;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Authentication required to record payments.');
  END IF;

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RETURN jsonb_build_object('success', false, 'error', 'Payment amount must be greater than zero.');
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = v_user_id AND LOWER(role) = 'admin' AND is_active = true
  ) INTO v_is_admin;

  SELECT * INTO v_client
  FROM public.clients
  WHERE id = p_client_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Client record not found.');
  END IF;

  IF NOT v_is_admin AND v_client.assigned_salesperson <> v_user_id AND v_client.created_by <> v_user_id THEN
    RETURN jsonb_build_object('success', false, 'error', 'You are not authorized to record payments for this client.');
  END IF;

  SELECT COALESCE(SUM(
    CASE
      WHEN balance_due IS NOT NULL THEN balance_due
      ELSE GREATEST(0, total_amount - COALESCE(amount_paid, 0))
    END
  ), 0)
  INTO v_remaining_receivable
  FROM public.invoices
  WHERE client_id = p_client_id
    AND status NOT IN ('Draft', 'Void', 'Cancelled');

  v_payment_status := COALESCE(p_status, 'Verified');

  IF v_payment_status IN ('Verified', 'Completed', 'Received', 'Approved')
     AND (p_amount > (v_remaining_receivable + 0.009)) THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Payment amount (₹' || p_amount || ') exceeds the total remaining invoice balance (₹' || v_remaining_receivable || ').'
    );
  END IF;

  INSERT INTO public.payments (
    client_id, amount, payment_date, payment_method, transaction_ref,
    status, notes, recorded_by, verified_by
  ) VALUES (
    p_client_id, p_amount, p_payment_date, p_payment_method, p_transaction_ref,
    v_payment_status, p_notes, v_user_id,
    CASE WHEN v_payment_status IN ('Verified', 'Completed', 'Received', 'Approved') THEN v_user_id ELSE NULL END
  ) RETURNING id INTO v_payment_id;

  IF p_installment_id IS NOT NULL AND v_payment_status IN ('Verified', 'Completed', 'Received', 'Approved') THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.installment_payment_allocations
      WHERE installment_id = p_installment_id AND payment_id = v_payment_id
    ) THEN
      INSERT INTO public.installment_payment_allocations (
        installment_id, payment_id, allocated_amount
      ) VALUES (
        p_installment_id, v_payment_id, p_amount
      );
    END IF;

    PERFORM public.recalculate_installment_status(p_installment_id);
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'payment_id', v_payment_id,
    'amount', p_amount,
    'remaining_balance', GREATEST(0, v_remaining_receivable - p_amount)
  );
END;
$$;

NOTIFY pgrst, 'reload schema';

