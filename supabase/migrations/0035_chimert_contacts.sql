-- Chimert's three contact-directory rows, ingested from their own
-- WhatsApp/business-card material (CHIMERT DOCUMENTATION SERVICES.txt +
-- Chimert Logistics Team.vcf + Chimert CAC team.vcf + Chimera Foodmart
-- Ikeja.vcf), same shape as the course-CSV rows already in these tables.
--
-- Three separate rows across three directories, not one row, because
-- Chimert actually runs three distinct businesses under related names:
-- Chimert Logistics (shipping), Chimert Concepts & Logistics Limited
-- (documentation/regulatory), and Chimera Foodmart Ikeja (foodstuffs
-- retail -- "Chimera" kept as-is, it's the literal name on that card, not
-- assumed to be a typo of "Chimert").
--
-- Idempotent like the other migrations -- safe to re-run after an edit;
-- guarded on name + phone so re-running this file never duplicates a row.

insert into public.shipping_logistics_contacts
  (service, name, state, place, offer, price_noted, month_posted, phones, email)
select
  'Shipping (Air & Sea Freight)',
  'Chimert Logistics',
  'Lagos',
  'Ikeja',
  'Ships goods to different parts of the world via air and sea',
  null, null,
  '+234 915 739 7208',
  null
where not exists (
  select 1 from public.shipping_logistics_contacts
  where name = 'Chimert Logistics' and phones = '+234 915 739 7208'
);

insert into public.documentation_contacts
  (service, name, state, place, offer, price_noted, month_posted, phones, email)
select
  'Business & Export Documentation',
  'Chimert Concepts & Logistics Limited',
  'Lagos',
  '4, Kolawole Odunsi Street, behind Federal Operation Unit, Nigerian Customs Services, Ikeja',
  'Export License Documentation, Business and Regulatory Documentation, Import & Export Documentation, Business Registration Support, Compliance Documentation',
  null, null,
  '0706 492 6095 | 0816 532 7722',
  null
where not exists (
  select 1 from public.documentation_contacts
  where name = 'Chimert Concepts & Logistics Limited' and phones = '0706 492 6095 | 0816 532 7722'
);

insert into public.local_supplier_contacts
  (supplier_group, supplier, city, state, products, phone_1, phone_2, email, social, price_listed, price_month, minimum_order, delivery_note, last_listed)
select
  'Foodstuffs & Organic Products',
  'Chimera Foodmart Ikeja',
  'Ikeja',
  'Lagos',
  'Foodstuffs, organic products',
  '+234 703 693 9576',
  null, null, null, null, null, null, null, null
where not exists (
  select 1 from public.local_supplier_contacts
  where supplier = 'Chimera Foodmart Ikeja' and phone_1 = '+234 703 693 9576'
);
