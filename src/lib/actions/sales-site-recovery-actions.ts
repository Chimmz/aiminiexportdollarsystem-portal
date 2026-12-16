'use server';

import { requireAdmin } from '@/lib/actions/admin-actions';
import {
  performSalesSitePaymentRecovery,
  type RecoverMissedSalesSitePaymentInput,
  type RecoverMissedSalesSitePaymentResult,
} from '@/lib/actions/sales-site-recovery-core';

export type { RecoverMissedSalesSitePaymentInput, RecoverMissedSalesSitePaymentResult };

// USE THIS to recover a lead who genuinely paid (verifiable on Paystack)
// but has no payments row here -- e.g. their browser never made it back to
// mini-export-web's /checkout/paystack-callback, so /api/webhooks/sales-
// site (the only normal place a sales-site payments row gets written)
// never got called even though the charge succeeded. Call it with just
// the buyer's email and the gateway's payment reference; it re-verifies
// with Paystack itself, decodes which plan(s) the charge covered, records
// the lead + payment(s) the same idempotent way the webhook route does
// (safe to call twice for the same reference -- returns 'already_recorded'
// instead of double-crediting), and sends the same receipt email a normal
// successful checkout would have triggered.
//
// This is the admin-gated entry point (the manual "Recover" button on
// /admin/leads) -- the actual logic lives in sales-site-recovery-core.ts
// so the Brevo automation webhook route can reuse it without going
// through requireAdmin(), which needs a signed-in session that a
// server-to-server webhook call will never have.
export async function recoverMissedSalesSitePayment(
  input: RecoverMissedSalesSitePaymentInput
): Promise<RecoverMissedSalesSitePaymentResult> {
  // This file is 'use server', so this function is a real Server Action
  // endpoint callable directly by anyone who can reach it, independent of
  // whether /admin/leads's own page gate ever rendered the button that
  // calls it -- this check is what actually enforces admin-only, not the
  // UI around it.
  await requireAdmin();
  return performSalesSitePaymentRecovery(input);
}
