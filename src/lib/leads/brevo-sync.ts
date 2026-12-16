import { createServiceClient } from '@/lib/supabase/service';
import { upsertBrevoContact, type BrevoContactAttributes } from '@/lib/brevo/contacts';

// Single place that pushes a lead's current state into Brevo as a contact.
// Call this any time a lead's funnel_stage changes (checkout started,
// payment recovered, converted) so Brevo's copy never drifts from what
// this app actually knows -- the automation's Condition node only ever
// sees what was last pushed here.
export async function syncLeadToBrevo(leadId: string, options?: { listIds?: number[] }): Promise<void> {
  const supabase = createServiceClient();

  const { data: lead, error } = await supabase
    .from('leads')
    .select(`email, name, funnel_stage, last_checkout_amount_kobo, last_checkout_plan_id`)
    .eq('id', leadId)
    .single();

  if (error || !lead) {
    throw new Error(`[brevo-sync] lead ${leadId} not found: ${error?.message ?? 'no row'}`);
  }

  const attributes: BrevoContactAttributes = {
    FUNNEL_STAGE: lead.funnel_stage,
  };
  if (lead.name) {
    // Brevo's default FIRSTNAME/LASTNAME fields, not a custom one -- the
    // automation's templates personalize with {{ contact.FIRSTNAME }}.
    const [firstName, ...rest] = lead.name.trim().split(/\s+/);
    attributes.FIRSTNAME = firstName;
    if (rest.length) attributes.LASTNAME = rest.join(' ');
  }
  if (lead.last_checkout_amount_kobo != null) {
    attributes.LAST_CHECKOUT_AMOUNT = lead.last_checkout_amount_kobo / 100;
  }
  // Plan id ('30-day', '3-month', ...), matching the Category attribute's
  // existing enum values in Brevo -- not the human-readable label.
  if (lead.last_checkout_plan_id) attributes.LAST_CHECKOUT_PLAN = lead.last_checkout_plan_id;

  await upsertBrevoContact({
    email: lead.email,
    attributes,
    listIds: options?.listIds,
  });
}
