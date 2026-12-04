-- Migration 073: Performance indexes for Clients, Services, Vendors, Payments, and Documents
CREATE INDEX IF NOT EXISTS idx_client_services_client_id
  ON public.client_services(client_id);

CREATE INDEX IF NOT EXISTS idx_client_services_assigned_employee_id
  ON public.client_services(assigned_employee_id);

CREATE INDEX IF NOT EXISTS idx_documents_client_service_id
  ON public.documents(client_service_id);

CREATE INDEX IF NOT EXISTS idx_invoices_client_id
  ON public.invoices(client_id);

CREATE INDEX IF NOT EXISTS idx_payments_client_id
  ON public.payments(client_id);

CREATE INDEX IF NOT EXISTS idx_vendor_payments_service_vendor_id
  ON public.vendor_payments(service_vendor_id);

CREATE INDEX IF NOT EXISTS idx_vendor_payments_vendor_id
  ON public.vendor_payments(vendor_id);

