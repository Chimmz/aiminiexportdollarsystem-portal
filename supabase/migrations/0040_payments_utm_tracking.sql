-- Lets a sales-site payment carry whatever campaign touch actually led to
-- it (e.g. "recovery_email_1" vs the lead's original ad campaign in
-- leads.utm_*), distinct columns since the two can differ -- a lead
-- originally from a Meta ad can still convert off a later recovery email.
-- Populated by recordSalesSitePayment (leads-actions.ts) when the
-- /api/webhooks/sales-site caller (mini-export-web) includes them in its
-- payload; null until that side is updated to actually send them.
alter table public.payments
  add column if not exists utm_source text,
  add column if not exists utm_medium text,
  add column if not exists utm_campaign text,
  add column if not exists utm_content text;
