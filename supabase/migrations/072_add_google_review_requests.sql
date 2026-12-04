-- Migration 072: Google Review Request tracking for completed client services
CREATE TABLE IF NOT EXISTS public.google_review_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  service_id UUID NOT NULL REFERENCES public.client_services(id) ON DELETE CASCADE,
  sent_by UUID REFERENCES auth.users(id),
  recipient_phone TEXT NOT NULL,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  delivery_status TEXT NOT NULL DEFAULT 'Sent' CHECK (delivery_status IN ('Not Sent', 'Sent', 'Failed', 'Resent')),
  attempts INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_google_review_requests_service_id
  ON public.google_review_requests(service_id);

CREATE INDEX IF NOT EXISTS idx_google_review_requests_client_id
  ON public.google_review_requests(client_id);

ALTER TABLE public.google_review_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins full access on google_review_requests"
  ON public.google_review_requests FOR ALL TO authenticated
  USING (public.is_admin());

CREATE POLICY "Salespersons manage review requests for assigned clients"
  ON public.google_review_requests FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.clients
      WHERE clients.id = google_review_requests.client_id
        AND (clients.assigned_salesperson = auth.uid() OR clients.created_by = auth.uid() OR public.is_admin())
    )
  );

