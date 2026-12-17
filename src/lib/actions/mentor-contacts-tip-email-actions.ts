'use server';

import { render } from '@react-email/render';
import { Resend } from 'resend';
import { requireAdmin } from '@/lib/actions/admin-actions';
import { createServiceClient } from '@/lib/supabase/service';
import { MentorContactsTipEmail } from '@/emails/mentor-contacts-tip';

function getResendClient(): Resend {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error('Missing RESEND_API_KEY');
  return new Resend(apiKey);
}

// Same personal-feeling send address as the recovery email -- meant to
// read as coming from Chima directly, not the no-reply receipt address.
const TIP_FROM_ADDRESS = 'Chima <chima@send.aipoweredminiexportdollarsystem.online>';
const TIP_REPLY_TO = 'chima@aipoweredminiexportdollarsystem.online';

// This app's own dashboard, per CLAUDE.md -- not the sales site's root
// domain. Points signed-in members straight at the mentor chat.
const MENTOR_URL = 'https://account.aipoweredminiexportdollarsystem.online/dashboard/mentor';

// Static -- unlike the recovery email's subject, this one has no per-user
// variable in it. Still centralized here so the preview and the actual
// send can never drift apart.
const TIP_SUBJECT = 'Want buyer contacts? Just ask your AI mentor.';

// Shared by the send action and the preview action below.
async function renderForUser(
  userId: string,
): Promise<{ html: string; subject: string; firstName: string; email: string }> {
  const supabase = createServiceClient();
  const { data: user, error } = await supabase
    .from('users')
    .select('email, full_name')
    .eq('id', userId)
    .single();

  if (error || !user) {
    throw new Error(error?.message ?? 'User not found');
  }

  const firstName = user.full_name?.split(' ')[0] || 'there';
  const html = await render(MentorContactsTipEmail({ firstName, mentorUrl: MENTOR_URL }));

  return { html, subject: TIP_SUBJECT, firstName, email: user.email };
}

// Read-only -- used by the admin UI to show exactly what a send would
// produce, including the subject line (which never appears inside the
// rendered HTML itself), before anything actually goes out.
export async function getMentorContactsTipEmailPreviewHtml(
  userId: string,
): Promise<{ html: string; subject: string }> {
  await requireAdmin();
  const { html, subject } = await renderForUser(userId);
  return { html, subject };
}

export type SendMentorContactsTipEmailResult =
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

export async function sendMentorContactsTipEmail(
  userId: string,
  subjectOverride?: string,
): Promise<SendMentorContactsTipEmailResult> {
  await requireAdmin();

  let rendered: { html: string; subject: string; firstName: string; email: string };
  try {
    rendered = await renderForUser(userId);
  } catch (err) {
    return { status: 'error', message: err instanceof Error ? err.message : 'User not found' };
  }

  const subject = subjectOverride
    ? sanitizeSubject(subjectOverride, rendered.subject)
    : rendered.subject;

  const resend = getResendClient();
  const { error: sendError } = await resend.emails.send({
    from: TIP_FROM_ADDRESS,
    replyTo: TIP_REPLY_TO,
    to: rendered.email,
    subject,
    html: rendered.html,
  });

  if (sendError) {
    return { status: 'error', message: `Resend send failed: ${sendError.message}` };
  }

  await createServiceClient()
    .from('users')
    .update({ last_emailed_at: new Date().toISOString() })
    .eq('id', userId);

  return { status: 'sent' };
}
