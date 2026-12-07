-- Moves the "Export documents and registration" rows out of
-- shipping_logistics_contacts into documentation_contacts, where they
-- actually belong -- see 0008_documentation_contacts.sql's own comment:
-- shipping_logistics_contacts is for moving/packing goods,
-- documentation_contacts is for the paperwork that makes an export
-- legal. These rows (CAC registration, NEPC export licence, SCUML, FDA
-- registration, NAFDAC exemption, TIN/tax clearance, business-name
-- registration) have zero shipping/freight content and were
-- misclassified from the original CSV ingestion (surfaced when asking
-- Eva for documentation contacts returned these from the relaxation
-- cascade, while documentation_contacts itself only held one row).
--
-- Two of them carry Chimert's own phone numbers (0706 492 6095 and
-- 0816 532 7722 -- same as the Chimert row 0035 added by name), so
-- they're merged into that row's offer text instead of kept separate.
-- The other two (different phones, unrelated agents) move over as their
-- own standalone documentation_contacts rows.
--
-- Idempotent: every step is guarded so re-running this file after it's
-- already applied is a no-op.

-- The two unrelated agents (not Chimert) -> new documentation_contacts rows.
insert into public.documentation_contacts
  (service, name, state, place, offer, price_noted, month_posted, phones, email)
select service, name, state, place, offer, price_noted, month_posted, phones, email
from public.shipping_logistics_contacts s
where s.service = 'Export documents and registration'
  and s.phones in ('0913 922 8585 | 0706 327 7011', '0803 638 7407')
  and not exists (
    select 1 from public.documentation_contacts d where d.phones = s.phones
  );

delete from public.shipping_logistics_contacts
where service = 'Export documents and registration'
  and phones in ('0913 922 8585 | 0706 327 7011', '0803 638 7407');

-- The Chimert-phone rows -> merge their extra regulatory detail (CAC,
-- NEPC, SCUML, FDA, NAFDAC exemption, TIN/tax clearance) into Chimert's
-- own documentation_contacts row instead of keeping duplicates.
update public.documentation_contacts
set offer = offer || ' Also handles: CAC registration, NEPC export licence, SCUML, FDA registration, NAFDAC exemption for export, TIN and tax clearance.'
where name = 'Chimert Concepts & Logistics Limited'
  and offer not like '%NAFDAC exemption%';

delete from public.shipping_logistics_contacts
where service = 'Export documents and registration'
  and phones in ('0706 492 6095', '0816 532 7722');
