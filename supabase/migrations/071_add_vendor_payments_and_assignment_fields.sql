-- BRAND360s CRM — Migration 071: Service-level vendor assignment details & vendor_payments ledger
ALTER TABLE public.service_vendors
  ADD COLUMN IF NOT EXISTS work_description TEXT,
  ADD COLUMN IF NOT EXISTS assignment_date DATE DEFAULT CURRENT_DATE,
  ADD COLUMN IF NOT EXISTS expected_completion_date DATE;

CREATE TABLE IF NOT EXISTS public.vendor_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_vendor_id UUID NOT NULL REFERENCES public.service_vendors(id) ON DELETE CASCADE,
  vendor_id UUID NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
  amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  payment_method TEXT NOT NULL DEFAULT 'Bank Transfer',
  reference_number TEXT,
  receipt_url TEXT,
  notes TEXT,
  payment_status TEXT NOT NULL DEFAULT 'Recorded' CHECK (payment_status IN ('Recorded', 'Reversed')),
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vendor_payments_service_vendor_id
  ON public.vendor_payments (service_vendor_id);

CREATE INDEX IF NOT EXISTS idx_vendor_payments_vendor_id
  ON public.vendor_payments (vendor_id);

