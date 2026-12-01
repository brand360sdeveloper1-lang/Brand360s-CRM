-- BRAND360s CRM — Migration 067: Synchronize invoice_payment_allocations to linked payment_schedules
-- Ensures that verified, non-reversed payments allocated to an invoice automatically
-- allocate to linked active payment_schedules (installments) idempotently, without double-counting.

CREATE OR REPLACE FUNCTION public.sync_invoice_payment_to_installments(
  p_payment_id UUID,
  p_invoice_id UUID,
  p_allocated_amount NUMERIC
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_payment_status TEXT;
  v_already_allocated NUMERIC := 0;
  v_remaining_to_allocate NUMERIC := 0;
  v_inst RECORD;
  v_inst_remaining NUMERIC := 0;
  v_apply_amount NUMERIC := 0;
BEGIN
  IF p_payment_id IS NULL OR p_invoice_id IS NULL OR COALESCE(p_allocated_amount, 0) <= 0.009 THEN
    RETURN;
  END IF;

  SELECT LOWER(TRIM(COALESCE(status, '')))
    INTO v_payment_status
    FROM public.payments
   WHERE id = p_payment_id;

  IF v_payment_status NOT IN ('verified', 'completed', 'received', 'approved') THEN
    RETURN;
  END IF;

  -- Idempotency check: if this payment already has installment_payment_allocations
  -- for any installment linked to this invoice, do not allocate again.
  SELECT COALESCE(SUM(ia.allocated_amount), 0)
    INTO v_already_allocated
    FROM public.installment_payment_allocations ia
    JOIN public.payment_schedules ps ON ps.id = ia.installment_id
   WHERE ia.payment_id = p_payment_id
     AND ps.invoice_id = p_invoice_id;

  IF v_already_allocated > 0.009 THEN
    RETURN;
  END IF;

  v_remaining_to_allocate := ROUND(p_allocated_amount::NUMERIC, 2);

  FOR v_inst IN
    SELECT id, amount, COALESCE(amount_paid, 0) AS amount_paid
      FROM public.payment_schedules
     WHERE invoice_id = p_invoice_id
       AND COALESCE(status, 'Pending') <> 'Cancelled'
     ORDER BY due_date ASC NULLS LAST, installment_number ASC NULLS LAST, created_at ASC
  LOOP
    EXIT WHEN v_remaining_to_allocate <= 0.009;

    v_inst_remaining := GREATEST(0, ROUND((v_inst.amount - v_inst.amount_paid)::NUMERIC, 2));
    IF v_inst_remaining <= 0.009 THEN
      CONTINUE;
    END IF;

    v_apply_amount := LEAST(v_remaining_to_allocate, v_inst_remaining);

    INSERT INTO public.installment_payment_allocations (
      installment_id,
      payment_id,
      allocated_amount
    )
    VALUES (
      v_inst.id,
      p_payment_id,
      v_apply_amount
    );

    PERFORM public.recalculate_installment_status(v_inst.id);

    v_remaining_to_allocate := ROUND((v_remaining_to_allocate - v_apply_amount)::NUMERIC, 2);
  END LOOP;
END;
$$;

-- Trigger on invoice_payment_allocations INSERT
CREATE OR REPLACE FUNCTION public.trg_fn_sync_invoice_alloc_to_installments()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  PERFORM public.sync_invoice_payment_to_installments(
    NEW.payment_id,
    NEW.invoice_id,
    NEW.allocated_amount
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_invoice_alloc_to_installments ON public.invoice_payment_allocations;
CREATE TRIGGER trg_sync_invoice_alloc_to_installments
  AFTER INSERT ON public.invoice_payment_allocations
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_fn_sync_invoice_alloc_to_installments();

-- Trigger on payments status UPDATE (handles verification & reversal)
CREATE OR REPLACE FUNCTION public.trg_fn_sync_payment_status_to_installments()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_alloc RECORD;
  v_inst RECORD;
BEGIN
  IF LOWER(TRIM(COALESCE(NEW.status, ''))) = LOWER(TRIM(COALESCE(OLD.status, ''))) THEN
    RETURN NEW;
  END IF;

  -- If newly verified/completed/received/approved, sync any invoice allocations not yet on installments
  IF LOWER(TRIM(COALESCE(NEW.status, ''))) IN ('verified', 'completed', 'received', 'approved') THEN
    FOR v_alloc IN
      SELECT invoice_id, allocated_amount
        FROM public.invoice_payment_allocations
       WHERE payment_id = NEW.id
    LOOP
      PERFORM public.sync_invoice_payment_to_installments(
        NEW.id,
        v_alloc.invoice_id,
        v_alloc.allocated_amount
      );
    END LOOP;
  END IF;

  -- Always recalculate any installments linked to this payment (handles Reversed / Pending / Verified)
  FOR v_inst IN
    SELECT DISTINCT installment_id
      FROM public.installment_payment_allocations
     WHERE payment_id = NEW.id
  LOOP
    PERFORM public.recalculate_installment_status(v_inst.installment_id);
  END LOOP;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_payment_status_to_installments ON public.payments;
CREATE TRIGGER trg_sync_payment_status_to_installments
  AFTER UPDATE OF status ON public.payments
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_fn_sync_payment_status_to_installments();

-- Safe idempotent backfill for existing valid invoice_payment_allocations missing installment allocations
DO $$
DECLARE
  v_row RECORD;
BEGIN
  FOR v_row IN
    SELECT ipa.payment_id, ipa.invoice_id, ipa.allocated_amount
      FROM public.invoice_payment_allocations ipa
      JOIN public.payments p ON p.id = ipa.payment_id
     WHERE LOWER(TRIM(COALESCE(p.status, ''))) IN ('verified', 'completed', 'received', 'approved')
     ORDER BY p.payment_date ASC, p.created_at ASC, ipa.created_at ASC
  LOOP
    PERFORM public.sync_invoice_payment_to_installments(
      v_row.payment_id,
      v_row.invoice_id,
      v_row.allocated_amount
    );
  END LOOP;
END;
$$;

