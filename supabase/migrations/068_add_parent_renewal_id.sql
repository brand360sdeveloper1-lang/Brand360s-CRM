-- BRAND360s CRM — Migration 068: Link next-cycle renewals to their parent completed renewal
ALTER TABLE public.renewals
  ADD COLUMN IF NOT EXISTS parent_renewal_id UUID REFERENCES public.renewals(id) ON DELETE SET NULL;

-- Prevent duplicate non-cancelled next-cycle renewals for the same parent renewal
CREATE UNIQUE INDEX IF NOT EXISTS idx_renewals_unique_next_cycle
  ON public.renewals (parent_renewal_id)
  WHERE parent_renewal_id IS NOT NULL AND renewal_status <> 'Cancelled';

