// Thin wrapper around Paystack's REST API — nothing in here touches our
// own DB (that's payments-actions.ts); this file only knows how to talk to
// Paystack itself, same split as lib/ai/models.ts vs the mentor files that
// use it.

// LIVE_* wins once it exists — lets this app "graduate" to real charges by
// adding PAYSTACK_LIVE_SECRET_KEY/PAYSTACK_LIVE_PUBLIC_KEY to the
// environment alone, no code change, instead of the sibling
// affordable-onestop-shop project's single hardcoded live key.
function getSecretKey(): string {
  const key = process.env.PAYSTACK_LIVE_SECRET_KEY || process.env.PAYSTACK_TEST_SECRET_KEY;
  if (!key) throw new Error('Missing PAYSTACK_LIVE_SECRET_KEY / PAYSTACK_TEST_SECRET_KEY');
  return key;
}

export function isPaystackLiveMode(): boolean {
  return Boolean(process.env.PAYSTACK_LIVE_SECRET_KEY);
}

const PAYSTACK_API_BASE = 'https://api.paystack.co';

interface InitializeTransactionParams {
  email: string;
  amountKobo: number;
  reference: string;
  callbackUrl: string;
  metadata?: Record<string, unknown>;
}

interface InitializeTransactionResult {
  authorizationUrl: string;
  accessCode: string;
}

export async function initializeTransaction(
  params: InitializeTransactionParams
): Promise<InitializeTransactionResult> {
  const res = await fetch(`${PAYSTACK_API_BASE}/transaction/initialize`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${getSecretKey()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email: params.email,
      amount: params.amountKobo,
      currency: 'NGN',
      reference: params.reference,
      callback_url: params.callbackUrl,
      metadata: params.metadata,
    }),
  });

  const json = await res.json();
  if (!res.ok || !json?.status) {
    throw new Error(`Paystack initialize failed: ${json?.message ?? res.statusText}`);
  }

  return {
    authorizationUrl: json.data.authorization_url,
    accessCode: json.data.access_code,
  };
}

export interface PaystackVerifyResult {
  status: 'success' | 'failed' | 'abandoned' | string;
  reference: string;
  amountKobo: number;
  currency: string;
  domain: 'test' | 'live';
  paidAt: string | null;
  customerEmail: string | null;
  // How the charge was actually paid ('card', 'bank_transfer', 'ussd',
  // 'bank', 'mobile_money', 'qr') -- see migrations/0038. bank/cardType
  // come from the same authorization object Paystack always includes,
  // regardless of channel (e.g. a bank transfer's authorization.bank is
  // still the paying bank, not just a card issuer).
  channel: string | null;
  bank: string | null;
  cardType: string | null;
}

// Always re-verify server-side against Paystack's own API before crediting
// anything — called from both the webhook and the callback-page path, and
// never trust a webhook payload's own amount/status fields on their own
// (see the route handler's comment for why).
export async function verifyTransaction(reference: string): Promise<PaystackVerifyResult> {
  const res = await fetch(
    `${PAYSTACK_API_BASE}/transaction/verify/${encodeURIComponent(reference)}`,
    { headers: { Authorization: `Bearer ${getSecretKey()}` } }
  );

  const json = await res.json();
  if (!res.ok || !json?.status) {
    throw new Error(`Paystack verify failed: ${json?.message ?? res.statusText}`);
  }

  return {
    status: json.data.status,
    reference: json.data.reference,
    amountKobo: json.data.amount,
    currency: json.data.currency,
    domain: json.data.domain,
    paidAt: json.data.paid_at ?? null,
    customerEmail: json.data.customer?.email ?? null,
    channel: json.data.channel ?? null,
    bank: json.data.authorization?.bank ?? null,
    cardType: json.data.authorization?.card_type ?? null,
  };
}

export interface PaystackTransactionSummary {
  reference: string;
  amountKobo: number;
  currency: string;
  status: string;
  // Always present, unlike paidAt (null until/unless the charge actually
  // succeeds) -- the one timestamp every transaction has from the moment
  // initializeTransaction creates it, which is what the checkout-amount
  // backfill below needs to find the LATEST attempt for an email whose
  // checkout never succeeded.
  createdAt: string;
  paidAt: string | null;
  customerEmail: string | null;
}

// Backs the admin Leads page's reconciliation panel -- lists charges
// Paystack actually has on file, for diffing against our own
// `payments.payment_reference` (successful ones only, via the status
// param below) to surface a charge that succeeded but never got recorded
// here (e.g. the buyer's browser never made it back to mini-export-web's
// callback page, so its webhook to us never fired -- see
// sales-site-recovery-actions.ts), and for backfilling
// leads.last_checkout_amount_kobo on an old abandoned/failed attempt (no
// status filter, so every status in the window comes back -- see
// admin-actions.ts's backfillLeadCheckoutAmounts). Paginates through
// every page within the window rather than just the first, but stops at
// MAX_PAGES as a safety cap against an unexpectedly huge date range.
const MAX_RECONCILIATION_PAGES = 10;

export async function listRecentTransactions(
  sinceIso: string,
  status?: 'success' | 'failed' | 'abandoned'
): Promise<PaystackTransactionSummary[]> {
  const results: PaystackTransactionSummary[] = [];
  let page = 1;

  while (page <= MAX_RECONCILIATION_PAGES) {
    const url = new URL(`${PAYSTACK_API_BASE}/transaction`);
    if (status) url.searchParams.set('status', status);
    url.searchParams.set('from', sinceIso);
    url.searchParams.set('perPage', '50');
    url.searchParams.set('page', String(page));

    const res = await fetch(url, { headers: { Authorization: `Bearer ${getSecretKey()}` } });
    const json = await res.json();
    if (!res.ok || !json?.status) {
      throw new Error(`Paystack list transactions failed: ${json?.message ?? res.statusText}`);
    }

    for (const txn of json.data ?? []) {
      results.push({
        reference: txn.reference,
        amountKobo: txn.amount,
        currency: txn.currency,
        status: txn.status,
        createdAt: txn.created_at,
        paidAt: txn.paid_at ?? null,
        customerEmail: txn.customer?.email ?? null,
      });
    }

    const pageCount = json.meta?.pageCount ?? 1;
    if (page >= pageCount) break;
    page += 1;
  }

  return results;
}

export async function listRecentSuccessfulTransactions(
  sinceIso: string
): Promise<PaystackTransactionSummary[]> {
  return listRecentTransactions(sinceIso, 'success');
}

// HMAC-SHA512 of the raw request body, timing-safe compared against the
// x-paystack-signature header — the one thing that proves a webhook call
// actually came from Paystack and not an attacker who just knows our
// webhook URL. Takes the raw body text, never a re-serialized JSON object:
// JSON.stringify(JSON.parse(body)) is not guaranteed to produce the exact
// same bytes Paystack signed (key order, whitespace), which would make a
// legitimate call fail verification.
export async function verifyWebhookSignature(
  rawBody: string,
  signatureHeader: string | null
): Promise<boolean> {
  if (!signatureHeader) return false;

  const { createHmac, timingSafeEqual } = await import('node:crypto');
  const expected = createHmac('sha512', getSecretKey()).update(rawBody).digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const actualBuf = Buffer.from(signatureHeader, 'utf8');
  if (expectedBuf.length !== actualBuf.length) return false;

  return timingSafeEqual(expectedBuf, actualBuf);
}
