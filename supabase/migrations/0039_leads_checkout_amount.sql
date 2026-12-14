-- Companion to last_checkout_reference (0025): the amount/plan that
-- checkout attempt was actually for. Paystack itself shows this for an
-- abandoned/failed transaction attempt (visible in its own dashboard even
-- without a completed charge), but nothing on this side captured it --
-- confirmed live that every current checkout_started lead has zero rows
-- in payments, since mini-export-web only ever writes one once a payment
-- actually succeeds. Same "overwritten on each new attempt" semantics as
-- last_checkout_reference -- this is about the pre-payment attempt, not
-- the authoritative record (payments.amount_kobo/plan_id) a success gets.
alter table public.leads
  add column if not exists last_checkout_plan_id text references public.plans (id),
  add column if not exists last_checkout_amount_kobo bigint,
  add column if not exists last_checkout_currency text default 'NGN';
