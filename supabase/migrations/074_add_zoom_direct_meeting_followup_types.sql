-- Allow Call, Zoom, and Direct Meeting in client_follow_ups and follow_ups follow_up_type
ALTER TABLE public.client_follow_ups
  DROP CONSTRAINT IF EXISTS follow_ups_follow_up_type_check;

ALTER TABLE public.client_follow_ups
  ADD CONSTRAINT follow_ups_follow_up_type_check
  CHECK (follow_up_type IN (
    'Call',
    'Phone Call',
    'Zoom',
    'Direct Meeting',
    'Email',
    'Meeting',
    'Document Collection',
    'Document Request',
    'Payment Reminder',
    'Service Update',
    'Renewal Reminder',
    'Client Consultation',
    'General',
    'Other'
  ));

NOTIFY pgrst, 'reload schema';
