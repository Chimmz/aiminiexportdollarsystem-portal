-- Splits three more groups out of shipping_logistics_contacts into their
-- own directories, same reasoning as 0008's documentation_contacts split:
-- "packaging materials" and "branding/printing" and "processing
-- equipment/services" are different enough needs from moving/freighting
-- goods that a user asking for one usually isn't asking for the other,
-- and lumping them under one table made Eva's search results noisier
-- than they needed to be once the directory grew past its original CSV
-- shape.
--
-- Group -> table mapping (by the shipping_logistics_contacts.service
-- values as ingested):
--   packaging_contacts  <- 'Packaging materials', 'Packaging and sealing machines'
--   branding_contacts   <- 'Labels, printing and branding'
--   processing_contacts <- 'Dehydrators, dryers and food machines', 'Drying, processing and packing services'
--
-- What's left behind in shipping_logistics_contacts after this
-- (freight/trucking + Chimert's own air/sea listing) now actually
-- matches what the table name says.
--
-- Same shape as shipping_logistics_contacts/documentation_contacts
-- (service/name/state/place/offer/price_noted/month_posted/phones/email)
-- since it's the same kind of listing. Same RLS treatment (enabled, zero
-- policies, service-role only) and the same generated search_tsv over
-- (service, offer) as the other directories (see 0007/0008).
--
-- Idempotent like the other migrations -- safe to re-run after an edit.

create table if not exists public.packaging_contacts (
  id bigint generated always as identity primary key,
  service text,
  name text,
  state text,
  place text,
  offer text,
  price_noted text,
  month_posted text,
  phones text,
  email text,
  created_at timestamptz not null default now()
);
alter table public.packaging_contacts enable row level security;
alter table public.packaging_contacts add column if not exists search_tsv tsvector
  generated always as (to_tsvector('english', coalesce(service, '') || ' ' || coalesce(offer, ''))) stored;
create index if not exists packaging_contacts_search_tsv_idx
  on public.packaging_contacts using gin (search_tsv);

create table if not exists public.branding_contacts (
  id bigint generated always as identity primary key,
  service text,
  name text,
  state text,
  place text,
  offer text,
  price_noted text,
  month_posted text,
  phones text,
  email text,
  created_at timestamptz not null default now()
);
alter table public.branding_contacts enable row level security;
alter table public.branding_contacts add column if not exists search_tsv tsvector
  generated always as (to_tsvector('english', coalesce(service, '') || ' ' || coalesce(offer, ''))) stored;
create index if not exists branding_contacts_search_tsv_idx
  on public.branding_contacts using gin (search_tsv);

create table if not exists public.processing_contacts (
  id bigint generated always as identity primary key,
  service text,
  name text,
  state text,
  place text,
  offer text,
  price_noted text,
  month_posted text,
  phones text,
  email text,
  created_at timestamptz not null default now()
);
alter table public.processing_contacts enable row level security;
alter table public.processing_contacts add column if not exists search_tsv tsvector
  generated always as (to_tsvector('english', coalesce(service, '') || ' ' || coalesce(offer, ''))) stored;
create index if not exists processing_contacts_search_tsv_idx
  on public.processing_contacts using gin (search_tsv);

-- Move the rows. Guarded by phones not already present in the
-- destination table, so re-running this file after it's already applied
-- is a no-op rather than duplicating rows.

insert into public.packaging_contacts
  (service, name, state, place, offer, price_noted, month_posted, phones, email)
select service, name, state, place, offer, price_noted, month_posted, phones, email
from public.shipping_logistics_contacts s
where s.service in ('Packaging materials', 'Packaging and sealing machines')
  and not exists (select 1 from public.packaging_contacts p where p.phones = s.phones);

insert into public.branding_contacts
  (service, name, state, place, offer, price_noted, month_posted, phones, email)
select service, name, state, place, offer, price_noted, month_posted, phones, email
from public.shipping_logistics_contacts s
where s.service = 'Labels, printing and branding'
  and not exists (select 1 from public.branding_contacts b where b.phones = s.phones);

insert into public.processing_contacts
  (service, name, state, place, offer, price_noted, month_posted, phones, email)
select service, name, state, place, offer, price_noted, month_posted, phones, email
from public.shipping_logistics_contacts s
where s.service in ('Dehydrators, dryers and food machines', 'Drying, processing and packing services')
  and not exists (select 1 from public.processing_contacts pr where pr.phones = s.phones);

delete from public.shipping_logistics_contacts
where service in (
  'Packaging materials',
  'Packaging and sealing machines',
  'Labels, printing and branding',
  'Dehydrators, dryers and food machines',
  'Drying, processing and packing services'
);
