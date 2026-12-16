import { createServiceClient } from '@/lib/supabase/service';
import { verifyTransaction } from '@/lib/payments/paystack';
import { performSalesSitePaymentRecovery } from '@/lib/actions/sales-site-recovery-core';
import { syncLeadToBrevo } from '@/lib/leads/brevo-sync';

// Called by a "Call a webhook" step inside the Brevo checkout-recovery
// automation, placed right before the Condition node that decides whether
// to actually send the next email. The Condition node can only read
// Brevo's own copy of FUNNEL_STAGE -- which depends on every funnel_stage-
// writing code path remembering to call syncLeadToBrevo. This route is the
// safety net: it independently re-verifies with Paystack itself before
// that Condition check runs, so a missed sync can't cause a wrongly-sent
// "complete your purchase" email to someone who already paid.
//
// This is also where the exact bug that motivated this gets fixed, not
// just worked around: if Paystack shows the charge actually succeeded
// but this app never recorded it (the checkout-redirect-failure case),
// performSalesSitePaymentRecovery credits the payment for real -- the
// lead stops being treated as a lead at all, not just stops getting
// emailed.
//
// Brevo's exact webhook payload shape for this step isn't documented
// anywhere we could confirm, so extractEmail is deliberately defensive --
// check logs during testing and adjust the candidate list below if the
// real payload doesn't match any of them.
function isAuthorized(req: Request): boolean {
  const secret = process.env.BREVO_WEBHOOK_TOKEN;
  if (!secret) return true; // not configured yet -- don't block testing on it
  const header = req.headers.get('authorization');
  if (!header?.startsWith('Basic ')) return false;
  const decoded = Buffer.from(header.slice('Basic '.length), 'base64').toString('utf8');
  const [, password] = decoded.split(':');
  return password === secret;
}

function extractEmail(body: unknown): string | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  const contact = b.contact as Record<string, unknown> | undefined;
  const data = b.data as Record<string, unknown> | undefined;
  const candidates = [b.email, b.EMAIL, contact?.email, contact?.EMAIL, data?.email, data?.EMAIL];
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.includes('@')) return candidate;
  }
  return null;
}

export async function POST(req: Request) {
  if (!isAuthorized(req)) {
    return new Response('Unauthorized', { status: 401 });
  }

  const rawBody = await req.text();
  let body: unknown = null;
  try {
    body = rawBody ? JSON.parse(rawBody) : null;
  } catch {
    // fall through with body = null; logged below via the missing-email path
  }

  const email = extractEmail(body);
  if (!email) {
    console.error('[brevo webhook] could not find an email in payload:', rawBody);
    return new Response(null, { status: 200 });
  }

  const supabase = createServiceClient();
  const { data: lead } = await supabase
    .from('leads')
    .select('id, funnel_stage, last_checkout_reference')
    .ilike('email', email)
    .maybeSingle();

  if (!lead) {
    console.error('[brevo webhook] no lead found for email:', email);
    return new Response(null, { status: 200 });
  }

  if (lead.funnel_stage === 'paid' || lead.funnel_stage === 'converted') {
    // Already known to be resolved here -- just make sure Brevo's copy
    // reflects it, in case whatever changed it hasn't synced yet.
    await syncLeadToBrevo(lead.id).catch((err) => console.error('[brevo webhook] sync failed:', err));
    return new Response(null, { status: 200 });
  }

  if (lead.last_checkout_reference) {
    try {
      const txn = await verifyTransaction(lead.last_checkout_reference);
      if (txn.status === 'success') {
        await performSalesSitePaymentRecovery({
          email,
          paymentReference: lead.last_checkout_reference,
        });
      }
    } catch (err) {
      console.error('[brevo webhook] live Paystack re-check failed:', err);
    }
  }

  await syncLeadToBrevo(lead.id).catch((err) => console.error('[brevo webhook] sync failed:', err));
  return new Response(null, { status: 200 });
}
