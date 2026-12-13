'use server';

import { verifyTransaction } from '@/lib/payments/paystack';
import { recordSalesSitePayment } from '@/lib/actions/leads-actions';
import { getAllPlans, getPlanById } from '@/lib/actions/plans-actions';
import { sendPdfGuideReceiptEmail, sendUpgradeReceiptEmail } from '@/lib/actions/email-actions';
import { formatPlanPrice } from '@/lib/utils/plan-utils';
import { requireAdmin } from '@/lib/actions/admin-actions';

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
// Amount decoding only resolves a charge that matches a known plan's exact
// current price, alone or paired with one AI-access plan (the checkout-
// modal's "add 1 month of Eva" bump). It deliberately does NOT know about
// mini-export-web's thank-you-page downsell promo -- that discount amount
// lives in that repo, not this one, and duplicating it here would silently
// drift the moment either side changes it. A charge that doesn't decode
// cleanly (a promo'd amount, a mid-flight price change) comes back as
// 'amount_not_recognized' with the raw kobo total instead of guessing --
// pass overridePlanId (and overrideAddOnPlanId if the add-on was bundled
// in) once a human has confirmed what it actually was.
export interface RecoverMissedSalesSitePaymentInput {
  email: string;
  paymentReference: string;
  name?: string | null;
  phone?: string | null;
  overridePlanId?: string;
  overrideAddOnPlanId?: string | null;
}

export type RecoverMissedSalesSitePaymentResult =
  | {
      status: 'recovered';
      leadId: string;
      paymentId: string;
      addOnPaymentId: string | null;
      planId: string;
      addOnPlanId: string | null;
      emailSent: boolean;
    }
  | { status: 'already_recorded'; leadId: string; paymentId: string }
  | { status: 'not_successful'; paystackStatus: string }
  | { status: 'email_mismatch'; paystackEmail: string }
  | { status: 'amount_not_recognized'; amountKobo: number }
  | { status: 'error'; message: string };

export async function recoverMissedSalesSitePayment(
  input: RecoverMissedSalesSitePaymentInput
): Promise<RecoverMissedSalesSitePaymentResult> {
  // This file is 'use server', so this function is a real Server Action
  // endpoint callable directly by anyone who can reach it, independent of
  // whether /admin/leads's own page gate ever rendered the button that
  // calls it -- this check is what actually enforces admin-only, not the
  // UI around it.
  await requireAdmin();

  let txn;
  try {
    txn = await verifyTransaction(input.paymentReference);
  } catch (err) {
    return { status: 'error', message: err instanceof Error ? err.message : 'Paystack verify failed' };
  }

  if (txn.status !== 'success') {
    return { status: 'not_successful', paystackStatus: txn.status };
  }

  // Paystack's own customer email, not the caller's -- catches a
  // fat-fingered email or reference before it gets attributed to the
  // wrong lead, same principle as never trusting a client-supplied amount.
  if (txn.customerEmail && txn.customerEmail.toLowerCase() !== input.email.trim().toLowerCase()) {
    return { status: 'email_mismatch', paystackEmail: txn.customerEmail };
  }

  const plans = await getAllPlans();

  let planId: string | undefined = input.overridePlanId;
  let addOnPlanId: string | null = input.overrideAddOnPlanId ?? null;

  if (!planId) {
    const exact = plans.find((p) => p.priceKobo === txn.amountKobo);
    if (exact) {
      planId = exact.id;
    } else {
      // Mirrors the checkout-modal shape: a single non-AI base product
      // (pdf-guide today) optionally paired with one AI-access add-on --
      // not a brute-force "any two plans" search, since that could pair
      // plans that were never actually sold together.
      const bases = plans.filter((p) => !p.grantsAiAccess);
      const addOns = plans.filter((p) => p.grantsAiAccess);
      const matches = bases.flatMap((b) =>
        addOns
          .filter((a) => b.priceKobo + a.priceKobo === txn.amountKobo)
          .map((a) => ({ base: b, addOn: a }))
      );
      if (matches.length === 1) {
        planId = matches[0].base.id;
        addOnPlanId = matches[0].addOn.id;
      }
    }
  }

  if (!planId) {
    return { status: 'amount_not_recognized', amountKobo: txn.amountKobo };
  }

  const addOnAmountKobo = addOnPlanId
    ? plans.find((p) => p.id === addOnPlanId)?.priceKobo ?? 0
    : 0;
  const planAmountKobo = txn.amountKobo - addOnAmountKobo;

  const name = input.name?.trim() || null;
  const phone = input.phone?.trim() || null;

  const result = await recordSalesSitePayment({
    email: input.email,
    name,
    phone,
    gateway: 'paystack',
    paymentReference: input.paymentReference,
    amountKobo: planAmountKobo,
    currency: txn.currency,
    planId,
    paidAt: txn.paidAt ?? undefined,
    channel: txn.channel,
    bank: txn.bank,
    cardType: txn.cardType,
  });

  if (result.status === 'error') {
    return { status: 'error', message: result.message };
  }
  if (result.status === 'duplicate') {
    return { status: 'already_recorded', leadId: result.leadId, paymentId: result.paymentId };
  }

  let addOnPaymentId: string | null = null;
  if (addOnPlanId) {
    const addOnResult = await recordSalesSitePayment({
      email: input.email,
      name,
      phone,
      gateway: 'paystack',
      paymentReference: `${input.paymentReference}:addon`,
      amountKobo: addOnAmountKobo,
      currency: txn.currency,
      planId: addOnPlanId,
      paidAt: txn.paidAt ?? undefined,
      channel: txn.channel,
      bank: txn.bank,
      cardType: txn.cardType,
    });
    if (addOnResult.status !== 'error') addOnPaymentId = addOnResult.paymentId;
  }

  // Best-effort, same rule the webhook route follows -- a failed send must
  // never undo or report failure for the payment that's already recorded.
  let emailSent = false;
  try {
    const siteOrigin =
      process.env.NEXT_PUBLIC_SITE_URL ?? 'https://account.aipoweredminiexportdollarsystem.online';
    const plan = await getPlanById(planId);
    const firstName = name?.split(' ')[0] || 'there';
    const paidAtFormatted = new Date(txn.paidAt ?? Date.now()).toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });

    if (plan?.grantsAiAccess) {
      await sendUpgradeReceiptEmail({
        to: input.email,
        firstName,
        planLabel: plan.label,
        amountPaid: formatPlanPrice(planAmountKobo),
        paymentReference: input.paymentReference,
        paidAtFormatted,
        accessUntilFormatted: null,
        ctaUrl: `${siteOrigin}/sign-in?next=${encodeURIComponent('/dashboard/mentor')}`,
        ctaLabel: 'Sign in to access your mentor',
        requiresSignIn: true,
      });
    } else {
      await sendPdfGuideReceiptEmail({
        to: input.email,
        firstName,
        amountPaid: formatPlanPrice(planAmountKobo + addOnAmountKobo),
        paymentReference: input.paymentReference,
        paidAtFormatted,
        signInUrl: `${siteOrigin}/sign-in`,
        addOnMonthActive: Boolean(addOnPlanId),
      });
    }
    emailSent = true;
  } catch (err) {
    console.error('[sales-site-recovery] receipt email failed:', err);
  }

  return {
    status: 'recovered',
    leadId: result.leadId,
    paymentId: result.paymentId,
    addOnPaymentId,
    planId,
    addOnPlanId,
    emailSent,
  };
}
