import { verifyTransaction } from '@/lib/payments/paystack';
import { recordSalesSitePayment } from '@/lib/actions/leads-actions';
import { getAllPlans, getPlanById } from '@/lib/actions/plans-actions';
import { sendPdfGuideReceiptEmail, sendUpgradeReceiptEmail } from '@/lib/actions/email-actions';
import { formatPlanPrice } from '@/lib/utils/plan-utils';

// The actual recovery logic, with no auth check of its own -- split out of
// sales-site-recovery-actions.ts so it can be called both from that
// admin-gated Server Action (the manual "Recover" button) and from the
// Brevo automation webhook route, which has no admin session to check
// against. Callers are responsible for whatever authorization applies to
// them; this function just trusts the email/reference it's given.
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

export async function performSalesSitePaymentRecovery(
  input: RecoverMissedSalesSitePaymentInput
): Promise<RecoverMissedSalesSitePaymentResult> {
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
