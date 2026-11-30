-- Store immutable per-invoice-allocation historical financial snapshots on issued receipts
ALTER TABLE public.payment_receipts
  ADD COLUMN IF NOT EXISTS allocation_snapshots JSONB,
  ADD COLUMN IF NOT EXISTS snapshot_generated_at TIMESTAMPTZ;

