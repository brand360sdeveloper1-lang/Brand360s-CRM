-- BRAND360s CRM — Migration 069: Support Stop Renewal (Not Renewing) lifecycle state
ALTER TABLE public.renewals
  ADD COLUMN IF NOT EXISTS is_not_renewing BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS not_renewing_reason TEXT,
  ADD COLUMN IF NOT EXISTS not_renewing_at TIMESTAMPTZ;

