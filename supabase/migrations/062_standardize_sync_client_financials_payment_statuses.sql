-- ==============================================================================
-- BRAND360s CRM — Migration 062: Standardize Payment Statuses in sync_client_financials()
-- ==============================================================================
-- Aligns public.sync_client_financials() with reports.ts, payments.ts, and
-- Migration 061 so that valid collected payments include:
--   ('Verified', 'Completed', 'Received', 'Approved')
-- while excluding 'Reversed', 'Pending', 'Rejected', and other non-collected statuses.
--
-- Rollback: Restore `WHERE client_id = target_client_id AND status = 'Verified';`
-- from Migration 040_invoice_based_payment_limits.sql.

CREATE OR REPLACE FUNCTION public.sync_client_financials()
RETURNS TRIGGER AS $$
DECLARE
  target_client_id UUID;
  total_contract NUMERIC(12, 2);
  total_paid NUMERIC(12, 2);
  remaining_invoice_balance NUMERIC(12, 2);
  next_installment RECORD;
BEGIN
  IF TG_OP = 'DELETE' THEN
    target_client_id := OLD.client_id;
  ELSE
    target_client_id := NEW.client_id;
  END IF;

  IF target_client_id IS NULL THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  -- 1. Sum valid, non-reversed collected payments
  SELECT COALESCE(SUM(amount), 0)
  INTO total_paid
  FROM public.payments
  WHERE client_id = target_client_id
    AND status IN ('Verified', 'Completed', 'Received', 'Approved');

  -- 2. Get contract value from services (active, non-cancelled)
  SELECT COALESCE(SUM(COALESCE(total_amount, service_fee + govt_fee, 0.00)), 0.00)
  INTO total_contract
  FROM public.client_services
  WHERE client_id = target_client_id AND service_status <> 'Cancelled';

  -- 3. Calculate remaining outstanding invoice balance (Issued invoices only)
  SELECT COALESCE(SUM(
    CASE 
      WHEN balance_due IS NOT NULL THEN balance_due 
      ELSE GREATEST(0, total_amount - COALESCE(amount_paid, 0)) 
    END
  ), 0)
  INTO remaining_invoice_balance
  FROM public.invoices
  WHERE client_id = target_client_id AND status NOT IN ('Draft', 'Void', 'Cancelled');

  -- 4. Find earliest unpaid or partially paid installment
  SELECT amount - amount_paid AS due_amount, due_date
  INTO next_installment
  FROM public.payment_schedules
  WHERE client_id = target_client_id 
    AND status IN ('Pending', 'Partially Paid', 'Overdue')
  ORDER BY due_date ASC
  LIMIT 1;

  -- 5. Update the clients table
  UPDATE public.clients
  SET 
    contract_value = total_contract,
    payments_received = total_paid,
    balance_receivable = remaining_invoice_balance,
    next_payment_due_amount = COALESCE(next_installment.due_amount, remaining_invoice_balance),
    next_payment_due_date = next_installment.due_date,
    payment_status = CASE 
      WHEN total_contract > 0 AND remaining_invoice_balance = 0 AND total_paid > 0 THEN 'Paid in full'
      WHEN next_installment.due_date IS NOT NULL AND next_installment.due_date < CURRENT_DATE THEN 'Overdue'
      WHEN total_paid > 0 THEN 'Partially Paid'
      ELSE 'Upcoming'
    END,
    updated_at = TIMEZONE('utc', NOW())
  WHERE id = target_client_id;

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

NOTIFY pgrst, 'reload schema';

