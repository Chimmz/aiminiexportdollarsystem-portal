-- Paystack's verify response reports how a charge was actually paid
-- (card / bank transfer / ussd / etc.) and, for card/bank channels, which
-- bank or card type -- useful for the admin Payments page to show real
-- payment-method mix, not just the amount. Nullable: only ever populated
-- for a payment this app verified directly with Paystack itself (the
-- in-portal webhook/callback path, and the sales-site recovery action) --
-- an ordinary sales-site payment (mini-export-web verifies with its own
-- gateway call, never ours -- see CLAUDE.md) has no verify response to
-- pull this from, so it stays null.
alter table public.payments
  add column if not exists channel text,
  add column if not exists bank text,
  add column if not exists card_type text;
