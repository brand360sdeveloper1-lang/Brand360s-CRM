-- ==============================================================================
-- BRAND360s CRM — Conditional Repair Script for B360-1024 (one percent / nov month)
-- ==============================================================================
-- DO NOT EXECUTE WITHOUT EXPLICIT APPROVAL.
-- Preconditions:
--   - Payment 5c34c4ed-c1b0-4d4b-bbbf-2b4e6b411a8a is Verified (₹10,000)
--   - Installment 369138a3-9023-49d8-b10e-0d8c0be5038c has 0 rows in installment_payment_allocations
--   - Payment has 0 rows in installment_payment_allocations

BEGIN;

DO $$
DECLARE
  v_payment_status TEXT;
  v_payment_amount NUMERIC;
  v_alloc_count INTEGER;
BEGIN
  SELECT status, amount INTO v_payment_status, v_payment_amount
  FROM public.payments
  WHERE id = '5c34c4ed-c1b0-4d4b-bbbf-2b4e6b411a8a'
  FOR UPDATE;

  IF NOT FOUND OR v_payment_status <> 'Verified' OR v_payment_amount <> 10000 THEN
    RAISE EXCEPTION 'Precondition failed: payment 5c34c4ed-c1b0-4d4b-bbbf-2b4e6b411a8a is not Verified ₹10,000';
  END IF;

  SELECT COUNT(*) INTO v_alloc_count
  FROM public.installment_payment_allocations
  WHERE payment_id = '5c34c4ed-c1b0-4d4b-bbbf-2b4e6b411a8a'
     OR installment_id = '369138a3-9023-49d8-b10e-0d8c0be5038c';

  IF v_alloc_count > 0 THEN
    RAISE EXCEPTION 'Precondition failed: allocation already exists (count = %)', v_alloc_count;
  END IF;

  INSERT INTO public.installment_payment_allocations (
    installment_id, payment_id, allocated_amount
  ) VALUES (
    '369138a3-9023-49d8-b10e-0d8c0be5038c',
    '5c34c4ed-c1b0-4d4b-bbbf-2b4e6b411a8a',
    10000
  );

  PERFORM public.recalculate_installment_status('369138a3-9023-49d8-b10e-0d8c0be5038c');
END $$;

COMMIT;

