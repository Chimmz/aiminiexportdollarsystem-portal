import { brevoFetch } from './client';

export interface BrevoContactAttributes {
  FUNNEL_STAGE?: string;
  FIRSTNAME?: string;
  LASTNAME?: string;
  LAST_CHECKOUT_AMOUNT?: number;
  LAST_CHECKOUT_PLAN?: string;
}

export interface UpsertBrevoContactInput {
  email: string;
  attributes?: BrevoContactAttributes;
  listIds?: number[];
}

// POST /contacts with updateEnabled creates-or-updates in one call -- no
// need to check existence first. Brevo returns 201 for a new contact and
// 204 for an updated one; brevoFetch treats both as success.
export async function upsertBrevoContact(input: UpsertBrevoContactInput): Promise<void> {
  await brevoFetch('/contacts', {
    method: 'POST',
    body: JSON.stringify({
      email: input.email,
      attributes: input.attributes,
      listIds: input.listIds,
      updateEnabled: true,
    }),
  });
}
