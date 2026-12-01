-- BRAND360s CRM — Migration 070: Repair renewals marked Renewed while unpaid or uninvoiced
UPDATE public.renewals r
SET renewal_status = 'Pending'
WHERE r.renewal_status = 'Renewed'
  AND (
    r.invoice_id IS NULL
    OR EXISTS (
      SELECT 1
      FROM public.invoices i
      WHERE i.id = r.invoice_id
        AND (
          i.status = 'Cancelled'
          OR COALESCE(i.balance_due, 0) > 0.009
        )
    )
  );
