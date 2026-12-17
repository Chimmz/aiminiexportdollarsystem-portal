'use server';

import { render } from '@react-email/render';
import { Resend } from 'resend';
import { requireAdmin } from '@/lib/actions/admin-actions';
import { createServiceClient } from '@/lib/supabase/service';
import { CheckoutRecovery1Email } from '@/emails/checkout-recovery-1';

function getResendClient(): Resend {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error('Missing RESEND_API_KEY');
  return new Resend(apiKey);
}

// Not getFromAddress() from email-actions.ts on purpose -- that's the
// no-reply receipt address; this is a manual, personal-feeling send,
// meant to read as coming from Chima directly, same domain so no extra
// Resend verification is needed.
const RECOVERY_FROM_ADDRESS = 'Chima <chima@send.aipoweredminiexportdollarsystem.online>';

// The send-only subdomain above likely has no real inbox -- the email's
// own copy tells people to "email me directly" at the real mailbox
// (chima@ the root domain, per CLAUDE.md), so replies need to land there
// regardless of what the From header shows.
const RECOVERY_REPLY_TO = 'chima@aipoweredminiexportdollarsystem.online';

// Points at the sales site's homepage -- there's no resume-checkout deep
// link today, so this is the best available destination until one exists.
// UTM params let a completed purchase be traced back to this exact send --
// see migrations/0040_payments_utm_tracking.sql and recordSalesSitePayment.
// Only takes effect once mini-export-web's checkout flow is updated to
// read these off the URL and forward them to /api/webhooks/sales-site.
const CONTINUE_CHECKOUT_URL =
  'https://aipoweredminiexportdollarsystem.online/?utm_source=email&utm_medium=email&utm_campaign=checkout_recovery&utm_content=email_1';

// Shared by the send action and the preview action below -- both need the
// same lead lookup, firstName derivation, rendered html and subject.
async function renderForLead(
  leadId: string,
): Promise<{ html: string; subject: string; firstName: string; email: string }> {
  const supabase = createServiceClient();
  const { data: lead, error } = await supabase
    .from('leads')
    .select('email, name')
    .eq('id', leadId)
    .single();

  if (error || !lead) {
    throw new Error(error?.message ?? 'Lead not found');
  }

  const firstName = lead.name?.split(' ')[0] || 'there';
  const html = await render(CheckoutRecovery1Email({ firstName, continueUrl: CONTINUE_CHECKOUT_URL }));
  const subject = `${firstName}, what changed your mind?`;

  return { html, subject, firstName, email: lead.email };
}

// Read-only -- used by the admin UI to show exactly what a send would
// produce, including the subject line (which never appears inside the
// rendered HTML itself), before anything actually goes out.
export async function getCheckoutRecovery1EmailPreviewHtml(
  leadId: string,
): Promise<{ html: string; subject: string }> {
  await requireAdmin();
  const { html, subject } = await renderForLead(leadId);
  return { html, subject };
}

export type SendCheckoutRecovery1EmailResult =
  | { status: 'sent' }
  | { status: 'error'; message: string };

// Admin can overwrite the subject in the UI before sending -- strip any
// stray newline so a pasted subject can't slip extra headers into the
// Resend call (basic header-injection hygiene, not a trust boundary issue
// since only admins reach this).
function sanitizeSubject(subject: string, fallback: string): string {
  const cleaned = subject.replace(/[\r\n]+/g, ' ').trim();
  return cleaned || fallback;
}

export async function sendCheckoutRecovery1Email(
  leadId: string,
  subjectOverride?: string,
): Promise<SendCheckoutRecovery1EmailResult> {
  await requireAdmin();

  let rendered: { html: string; subject: string; firstName: string; email: string };
  try {
    rendered = await renderForLead(leadId);
  } catch (err) {
    return { status: 'error', message: err instanceof Error ? err.message : 'Lead not found' };
  }

  const subject = subjectOverride
    ? sanitizeSubject(subjectOverride, rendered.subject)
    : rendered.subject;

  const resend = getResendClient();
  const { error: sendError } = await resend.emails.send({
    from: RECOVERY_FROM_ADDRESS,
    replyTo: RECOVERY_REPLY_TO,
    to: rendered.email,
    subject,
    html: rendered.html,
  });

  if (sendError) {
    return { status: 'error', message: `Resend send failed: ${sendError.message}` };
  }

  // Bookkeeping only -- nothing reads this yet, but it's the column meant
  // for exactly this ("have we already emailed this lead"), so keep it
  // current rather than leaving it permanently null.
  await createServiceClient()
    .from('leads')
    .update({ last_emailed_at: new Date().toISOString() })
    .eq('id', leadId);

  return { status: 'sent' };
}
