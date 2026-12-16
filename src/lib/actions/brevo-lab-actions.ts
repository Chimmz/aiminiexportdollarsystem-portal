'use server';

import { requireAdmin } from '@/lib/actions/admin-actions';
import { getBrevoLists, type BrevoListOption } from '@/lib/brevo/lists';
import { upsertBrevoContact } from '@/lib/brevo/contacts';

export type { BrevoListOption };

export async function getBrevoListOptions(): Promise<BrevoListOption[]> {
  await requireAdmin();
  return getBrevoLists();
}

// Manual test harness only -- adds one email to a chosen Brevo list to fire
// whatever automation triggers on it, without touching the real leads
// table or Brevo's own UI. FUNNEL_STAGE is set explicitly to a known
// unpaid stage (a real lead would already have this from syncLeadToBrevo
// before ever being listed) so a Condition step reads a deterministic
// value instead of an unset attribute.
export async function addTestEmailToBrevoList(email: string, listId: number): Promise<void> {
  await requireAdmin();
  await upsertBrevoContact({
    email,
    listIds: [listId],
    attributes: { FUNNEL_STAGE: 'checkout_started' },
  });
}
