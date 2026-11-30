-- Reusable deliverables library per service (supplements built-in catalogue)
CREATE TABLE IF NOT EXISTS public.service_deliverables_library (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_name TEXT NOT NULL,
  deliverable TEXT NOT NULL,
  deliverable_type TEXT NOT NULL DEFAULT 'Document',
  is_standard BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (service_name, deliverable)
);

CREATE INDEX IF NOT EXISTS idx_service_deliverables_library_service_name
  ON public.service_deliverables_library (LOWER(service_name));
