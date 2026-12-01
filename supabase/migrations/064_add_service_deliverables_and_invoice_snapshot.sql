-- ==============================================================================
-- BRAND360s CRM — Migration 064: Service Deliverables & Invoice Snapshot
-- ==============================================================================
-- Adds nullable JSONB deliverables columns to:
--   1. public.client_services (stores selected/custom deliverables for the service)
--   2. public.invoice_items (stores immutable snapshot at invoice issuance)
-- Existing records remain untouched (NULL falls back to catalogue template).

ALTER TABLE public.client_services
ADD COLUMN IF NOT EXISTS deliverables JSONB DEFAULT NULL;

ALTER TABLE public.invoice_items
ADD COLUMN IF NOT EXISTS deliverables JSONB DEFAULT NULL;

NOTIFY pgrst, 'reload schema';

