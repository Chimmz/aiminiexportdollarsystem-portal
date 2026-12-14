'use server';

import { redirect } from 'next/navigation';
import { createServiceClient } from '@/lib/supabase/service';
import { requireCurrentUser } from '@/lib/actions/user-actions';
import { listRecentSuccessfulTransactions, listRecentTransactions } from '@/lib/payments/paystack';
import type { CurrentUser } from '@/lib/utils/user-utils';
import { INTAKE_QUESTIONS } from '@/lib/utils/intake-utils';

// Cross-cutting, admin-only queries that read across every user/lead/
// payment at once -- unlike the rest of lib/actions/*, which is always
// scoped to one signed-in user's own rows. Every query here goes through
// the service-role client and bypasses RLS by design; the one thing
// standing between this and a regular member is requireAdmin() itself.

// Called from /admin's layout.tsx -- the single gate every admin page
// sits behind. Redirects a non-admin straight to /dashboard rather than a
// 404/403 page, same "just bounce them" treatment proxy.ts/dashboard/
// layout.tsx already use for signed-out/unonboarded visitors.
export async function requireAdmin(): Promise<CurrentUser> {
  const { user } = await requireCurrentUser();
  if (user.role !== 'admin') {
    redirect('/dashboard');
  }
  return user;
}

const RECONCILIATION_WINDOW_DAYS = 30;
const TIMELINE_WINDOW_DAYS = 30;

export interface AdminOverviewStats {
  totalUsers: number;
  engagedUsers: number; // trial or active -- i.e. not expired
  totalRevenueKobo: number;
  lifetimeTokensUsed: number;
  bumpRatePercent: number | null; // null when there's no base purchase yet to divide by
  funnelCounts: Record<string, number>;
}

// One pass over a handful of small, cheap aggregate queries -- at this
// user base size (low hundreds at most for the foreseeable future), a
// plain count()/select() per metric is simpler and plenty fast; this
// isn't the shape to reach for once any of these tables is genuinely
// large.
export async function getOverviewStats(): Promise<AdminOverviewStats> {
  const supabase = createServiceClient();

  const [
    { count: totalUsers },
    { data: accessRows },
    { data: revenueRows },
    { data: tokenRows },
    { data: bumpBaseRows },
    { data: bumpAddonRows },
    { data: leadRows },
  ] = await Promise.all([
    supabase.from('users').select('id', { count: 'exact', head: true }),
    supabase.from('user_access_status').select('status'),
    supabase.from('payments').select('amount_kobo').eq('status', 'success'),
    supabase.from('token_usage').select('tokens'),
    supabase
      .from('payments')
      .select('payment_reference')
      .eq('status', 'success')
      .not('lead_id', 'is', null)
      .not('payment_reference', 'like', '%:addon'),
    supabase
      .from('payments')
      .select('payment_reference')
      .eq('status', 'success')
      .like('payment_reference', '%:addon'),
    supabase.from('leads').select('funnel_stage'),
  ]);

  const engagedUsers = (accessRows ?? []).filter((r) => r.status !== 'expired').length;
  const totalRevenueKobo = (revenueRows ?? []).reduce((sum, r) => sum + r.amount_kobo, 0);
  const lifetimeTokensUsed = (tokenRows ?? []).reduce((sum, r) => sum + r.tokens, 0);

  const baseCount = bumpBaseRows?.length ?? 0;
  const addonCount = bumpAddonRows?.length ?? 0;
  const bumpRatePercent = baseCount > 0 ? Math.round((addonCount / baseCount) * 1000) / 10 : null;

  const funnelCounts: Record<string, number> = {};
  for (const row of leadRows ?? []) {
    funnelCounts[row.funnel_stage] = (funnelCounts[row.funnel_stage] ?? 0) + 1;
  }

  return {
    totalUsers: totalUsers ?? 0,
    engagedUsers,
    totalRevenueKobo,
    lifetimeTokensUsed,
    bumpRatePercent,
    funnelCounts,
  };
}

export interface OverviewTimelinePoint {
  date: string; // YYYY-MM-DD
  revenueKobo: number;
  signups: number;
}

// Zero-filled, fixed trailing window -- unlike token-usage-actions.ts's
// adaptive hour/day bucketing (built for one user's own, possibly tiny,
// usage history), this is a cross-user trend where a fixed daily window
// is the right unit from day one.
export async function getOverviewTimeline(): Promise<OverviewTimelinePoint[]> {
  const supabase = createServiceClient();
  const since = new Date(Date.now() - (TIMELINE_WINDOW_DAYS - 1) * 24 * 60 * 60 * 1000);
  since.setUTCHours(0, 0, 0, 0);
  const sinceIso = since.toISOString();

  const [{ data: paymentRows }, { data: userRows }] = await Promise.all([
    supabase
      .from('payments')
      .select('amount_kobo, paid_at')
      .eq('status', 'success')
      .gte('paid_at', sinceIso),
    supabase.from('users').select('created_at').gte('created_at', sinceIso),
  ]);

  const revenueByDate = new Map<string, number>();
  for (const row of paymentRows ?? []) {
    if (!row.paid_at) continue;
    const date = row.paid_at.slice(0, 10);
    revenueByDate.set(date, (revenueByDate.get(date) ?? 0) + row.amount_kobo);
  }

  const signupsByDate = new Map<string, number>();
  for (const row of userRows ?? []) {
    const date = row.created_at.slice(0, 10);
    signupsByDate.set(date, (signupsByDate.get(date) ?? 0) + 1);
  }

  const day = 24 * 60 * 60 * 1000;
  return Array.from({ length: TIMELINE_WINDOW_DAYS }, (_, i) => {
    const date = new Date(since.getTime() + i * day).toISOString().slice(0, 10);
    return {
      date,
      revenueKobo: revenueByDate.get(date) ?? 0,
      signups: signupsByDate.get(date) ?? 0,
    };
  });
}

export interface AdminLeadRow {
  id: string;
  name: string | null;
  email: string;
  phone: string | null;
  funnelStage: string;
  createdAt: string;
  convertedUserId: string | null;
  // The pre-payment checkout attempt's own amount/plan (migrations/0039),
  // null for a lead that never got as far as checkout_started, or one
  // whose attempt predates that migration and hasn't been backfilled yet
  // (see backfillLeadCheckoutAmounts below).
  lastCheckoutPlanLabel: string | null;
  lastCheckoutAmountKobo: number | null;
  lastCheckoutCurrency: string | null;
}

// Newest first, capped -- a nurture/recovery worklist, not a full export;
// revisit with real pagination once lead volume actually warrants it.
const LEADS_LIST_LIMIT = 200;

export async function getAdminLeadsList(): Promise<AdminLeadRow[]> {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from('leads')
    .select(
      `id, name, email, phone, funnel_stage, created_at, converted_user_id,
       last_checkout_amount_kobo, last_checkout_currency,
       last_checkout_plan:plans(label)`
    )
    .order('created_at', { ascending: false })
    .limit(LEADS_LIST_LIMIT);
  if (error) throw new Error(`admin leads list: ${error.message}`);

  return (data ?? []).map((row) => {
    // Same to-one-embed-inferred-as-array quirk getAdminPaymentsList
    // already works around -- last_checkout_plan_id is a plain FK, so
    // PostgREST returns a single object at runtime.
    const plan = row.last_checkout_plan as unknown as { label: string } | null;
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      phone: row.phone,
      funnelStage: row.funnel_stage,
      createdAt: row.created_at,
      convertedUserId: row.converted_user_id,
      lastCheckoutPlanLabel: plan?.label ?? null,
      lastCheckoutAmountKobo: row.last_checkout_amount_kobo,
      lastCheckoutCurrency: row.last_checkout_currency,
    };
  });
}

export interface LeadCheckoutBackfillSummary {
  backfilled: number;
  unmatched: number;
}

// One-off (but re-runnable) catch-up for leads whose checkout attempt
// predates migrations/0039, or landed before mini-export-web's own
// checkout-initiation code was updated to actually write
// last_checkout_amount_kobo itself -- Paystack still has the amount for
// an abandoned/failed attempt on its own side even though neither of
// this project's tables ever captured it (confirmed live: every current
// checkout_started lead has zero rows in `payments`, which only gets
// written once a charge succeeds). Matches by email, taking the LATEST
// Paystack transaction for that email in the window -- same
// "overwritten on each new attempt" semantics last_checkout_reference
// itself already uses, and leads.email is unique, so there's exactly one
// current attempt to find per lead, not several to disambiguate between.
export async function backfillLeadCheckoutAmounts(): Promise<LeadCheckoutBackfillSummary> {
  await requireAdmin();
  const supabase = createServiceClient();

  const { data: candidateRows, error } = await supabase
    .from('leads')
    .select('id, email, created_at')
    .in('funnel_stage', ['checkout_started', 'payment_failed', 'abandoned'])
    .is('last_checkout_amount_kobo', null);
  if (error) throw new Error(`checkout amount backfill: ${error.message}`);

  const candidates = candidateRows ?? [];
  if (candidates.length === 0) return { backfilled: 0, unmatched: 0 };

  const earliest = candidates.reduce(
    (min, row) => (row.created_at < min ? row.created_at : min),
    candidates[0].created_at
  );

  // No status filter -- an unresolved lead's attempt could currently sit
  // in any of Paystack's own non-success states (abandoned, failed, even
  // still "pending" if it's very recent).
  const [transactions, { data: planRows, error: plansError }] = await Promise.all([
    listRecentTransactions(earliest),
    supabase.from('plans').select('id, price_kobo'),
  ]);
  if (plansError) throw new Error(`checkout amount backfill: ${plansError.message}`);

  const planIdByAmount = new Map((planRows ?? []).map((p) => [p.price_kobo, p.id]));

  const latestTxnByEmail = new Map<string, (typeof transactions)[number]>();
  for (const txn of transactions) {
    if (!txn.customerEmail) continue;
    const key = txn.customerEmail.toLowerCase();
    const existing = latestTxnByEmail.get(key);
    if (!existing || txn.createdAt > existing.createdAt) {
      latestTxnByEmail.set(key, txn);
    }
  }

  let backfilled = 0;
  let unmatched = 0;
  for (const lead of candidates) {
    const txn = latestTxnByEmail.get(lead.email.toLowerCase());
    if (!txn) {
      unmatched += 1;
      continue;
    }

    const { error: updateError } = await supabase
      .from('leads')
      .update({
        last_checkout_plan_id: planIdByAmount.get(txn.amountKobo) ?? null,
        last_checkout_amount_kobo: txn.amountKobo,
        last_checkout_currency: txn.currency,
      })
      .eq('id', lead.id);
    if (updateError) throw new Error(`checkout amount backfill: ${updateError.message}`);
    backfilled += 1;
  }

  return { backfilled, unmatched };
}

export interface UnrecordedPaystackPayment {
  reference: string;
  amountKobo: number;
  currency: string;
  paidAt: string | null;
  customerEmail: string | null;
}

// The Leads page's reconciliation panel: Paystack's own record of what
// actually succeeded, diffed against payment_reference here, over the
// last RECONCILIATION_WINDOW_DAYS -- surfaces exactly the kind of gap
// that caused the missed sales-site payment this was built after (see
// sales-site-recovery-actions.ts), without waiting for a buyer to notice
// and report it. A reference ending ":addon" never appears here since
// Paystack has no such reference itself -- it's this app's own suffix
// for the bundled add-on's second payments row (see
// leads-actions.ts/recordSalesSitePayment) -- so no special-casing is
// needed to avoid a false "unrecorded" match on that half of a bump.
export async function getUnrecordedPaystackPayments(): Promise<UnrecordedPaystackPayment[]> {
  const since = new Date(Date.now() - RECONCILIATION_WINDOW_DAYS * 24 * 60 * 60 * 1000);

  const [transactions, { data: existingPayments, error }] = await Promise.all([
    listRecentSuccessfulTransactions(since.toISOString()),
    createServiceClient()
      .from('payments')
      .select('payment_reference')
      .gte('created_at', since.toISOString()),
  ]);
  if (error) throw new Error(`admin reconciliation: ${error.message}`);

  const recorded = new Set((existingPayments ?? []).map((r) => r.payment_reference));
  return transactions
    .filter((txn) => !recorded.has(txn.reference))
    .map((txn) => ({
      reference: txn.reference,
      amountKobo: txn.amountKobo,
      currency: txn.currency,
      paidAt: txn.paidAt,
      customerEmail: txn.customerEmail,
    }));
}

export interface AdminUserRow {
  id: string;
  email: string;
  fullName: string | null;
  role: 'user' | 'staff' | 'admin';
  status: 'trial' | 'active' | 'expired';
  paidAccessUntil: string | null;
  createdAt: string;
  hasConversations: boolean;
}

const USERS_LIST_LIMIT = 500;

export async function getAdminUsersList(): Promise<AdminUserRow[]> {
  const supabase = createServiceClient();
  const [{ data: userRows, error }, { data: accessRows }, { data: messageUserIds }] =
    await Promise.all([
      supabase
        .from('users')
        .select('id, email, full_name, role, created_at')
        .order('created_at', { ascending: false })
        .limit(USERS_LIST_LIMIT),
      supabase.from('user_access_status').select('user_id, status, paid_access_until'),
      supabase.from('messages').select('user_id'),
    ]);
  if (error) throw new Error(`admin users list: ${error.message}`);

  const accessByUser = new Map((accessRows ?? []).map((r) => [r.user_id, r]));
  const usersWithMessages = new Set((messageUserIds ?? []).map((r) => r.user_id));

  return (userRows ?? []).map((row) => {
    const access = accessByUser.get(row.id);
    return {
      id: row.id,
      email: row.email,
      fullName: row.full_name,
      role: row.role as AdminUserRow['role'],
      status: (access?.status as AdminUserRow['status']) ?? 'trial',
      paidAccessUntil: access?.paid_access_until ?? null,
      createdAt: row.created_at,
      hasConversations: usersWithMessages.has(row.id),
    };
  });
}

// The Users page's role dropdown -- a real Server Action endpoint once
// called from that client component, so it re-checks admin itself rather
// than trusting the page gate that rendered the dropdown (same reasoning
// as recoverMissedSalesSitePayment's own check). No self-demotion guard
// beyond that -- the one bootstrap admin already knows how to fix their
// own row directly in Supabase if they ever fat-finger this, same as
// every other hand-run-migration correction in this project's history;
// adding that guard now would be solving a problem that's never actually
// come up.
export async function updateUserRole(
  userId: string,
  role: 'user' | 'staff' | 'admin'
): Promise<{ status: 'ok' } | { status: 'error'; message: string }> {
  await requireAdmin();
  const supabase = createServiceClient();
  const { error } = await supabase.from('users').update({ role }).eq('id', userId);
  if (error) return { status: 'error', message: error.message };
  return { status: 'ok' };
}

export interface AdminPaymentRow {
  id: string;
  payerName: string | null;
  payerEmail: string | null;
  planId: string;
  planLabel: string;
  gateway: 'paystack' | 'flutterwave';
  channel: string | null;
  bank: string | null;
  cardType: string | null;
  amountKobo: number;
  currency: string;
  status: 'pending' | 'success' | 'failed' | 'abandoned';
  paymentReference: string;
  paidAt: string | null;
  createdAt: string;
}

const PAYMENTS_LIST_LIMIT = 300;

// Prefers the linked lead's captured name/email over the user row's --
// matches the direction data actually flows for a sales-site purchase
// (lead first, user only once/if they sign in; see convert-lead.ts), and
// falls back to the user row for an in-portal purchase, which has no
// lead at all.
export async function getAdminPaymentsList(): Promise<AdminPaymentRow[]> {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from('payments')
    .select(
      `id, plan_id, gateway, channel, bank, card_type, amount_kobo, currency, status,
       payment_reference, paid_at, created_at,
       lead:leads(name, email),
       payer:users(full_name, email),
       plan:plans(label)`
    )
    .order('created_at', { ascending: false })
    .limit(PAYMENTS_LIST_LIMIT);
  if (error) throw new Error(`admin payments list: ${error.message}`);

  return (data ?? []).map((row) => {
    // Same to-one-embed-inferred-as-array quirk requireCurrentUser already
    // works around (see user-actions.ts) -- lead_id/user_id are each a
    // plain FK, so PostgREST returns a single object at runtime even
    // though supabase-js's untyped inference can't tell that.
    const lead = row.lead as unknown as { name: string | null; email: string } | null;
    const payer = row.payer as unknown as { full_name: string | null; email: string } | null;
    const plan = row.plan as unknown as { label: string } | null;

    return {
      id: row.id,
      payerName: lead?.name ?? payer?.full_name ?? null,
      payerEmail: lead?.email ?? payer?.email ?? null,
      planId: row.plan_id,
      planLabel: plan?.label ?? row.plan_id,
      gateway: row.gateway as AdminPaymentRow['gateway'],
      channel: row.channel,
      bank: row.bank,
      cardType: row.card_type,
      amountKobo: row.amount_kobo,
      currency: row.currency,
      status: row.status as AdminPaymentRow['status'],
      paymentReference: row.payment_reference,
      paidAt: row.paid_at,
      createdAt: row.created_at,
    };
  });
}

const INTAKE_PROMPTS = new Map(INTAKE_QUESTIONS.map((q) => [q.id, q.prompt]));

// Only choice/select questions have a fixed value->label mapping worth
// resolving -- a boolean's raw 'yes'/'no' is handled separately below,
// and a text question's value is already free-form prose, nothing to
// look up.
const INTAKE_OPTION_LABELS = new Map<string, Map<string, string>>(
  INTAKE_QUESTIONS.filter((q) => q.type === 'choice' || q.type === 'select').map((q) => [
    q.id,
    new Map(q.options.map((o) => [o.value, o.label])),
  ])
);

// A chat_extracted/user_provided fact_type is open-ended prose chosen by
// the model or the user themselves (see schema_app.sql's own comment --
// 'location', 'experience_level', etc., with no fixed enum), so there's
// no lookup table for it the way intake answers have INTAKE_QUESTIONS --
// title-casing the raw snake_case is the best a generic label can do.
function humanizeFactType(factType: string): string {
  return factType
    .split('_')
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(' ');
}

function formatFactValue(factType: string, value: string): string {
  if (value === 'yes') return 'Yes';
  if (value === 'no') return 'No';
  return INTAKE_OPTION_LABELS.get(factType)?.get(value) ?? value;
}

export interface ProfileFact {
  factType: string;
  label: string;
  value: string;
  confidence: number | null;
  source: 'chat_extracted' | 'user_provided' | 'intake';
  updatedAt: string;
}

export interface AdminUserDetail {
  id: string;
  email: string;
  fullName: string | null;
  companyName: string | null;
  phone: string | null;
  country: string | null;
  role: 'user' | 'staff' | 'admin';
  status: 'trial' | 'active' | 'expired';
  paidAccessUntil: string | null;
  createdAt: string;
  activatedAt: string | null;
  intakeCompletedAt: string | null;
  // 'intake' facts (the first-login survey) vs 'chat_extracted' +
  // 'user_provided' (everything Eva has picked up on since, or the user
  // added themselves via the chat-controls rail) -- same split the user
  // asked for ("onboarding data" vs "llm-inferred profile facts"), even
  // though both live in the one profile_facts table (see migrations/0031).
  onboardingFacts: ProfileFact[];
  inferredFacts: ProfileFact[];
}

// Backs /admin/users/[id] -- the Users list links each row's name here
// rather than cramming profile/onboarding/fact data into the table.
export async function getAdminUserDetail(userId: string): Promise<AdminUserDetail | null> {
  const supabase = createServiceClient();
  const [{ data: userRow }, { data: accessRow }, { data: factRows }] = await Promise.all([
    supabase
      .from('users')
      .select(
        'id, email, full_name, company_name, phone, country, role, created_at, activated_at, intake_completed_at'
      )
      .eq('id', userId)
      .maybeSingle(),
    supabase
      .from('user_access_status')
      .select('status, paid_access_until')
      .eq('user_id', userId)
      .maybeSingle(),
    supabase
      .from('profile_facts')
      .select('fact_type, fact_value, confidence, source, updated_at')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false }),
  ]);
  if (!userRow) return null;

  const facts: ProfileFact[] = (factRows ?? []).map((row) => ({
    factType: row.fact_type,
    label:
      row.source === 'intake'
        ? INTAKE_PROMPTS.get(row.fact_type) ?? humanizeFactType(row.fact_type)
        : humanizeFactType(row.fact_type),
    value: row.source === 'intake' ? formatFactValue(row.fact_type, row.fact_value) : row.fact_value,
    confidence: row.confidence,
    source: row.source as ProfileFact['source'],
    updatedAt: row.updated_at,
  }));

  return {
    id: userRow.id,
    email: userRow.email,
    fullName: userRow.full_name,
    companyName: userRow.company_name,
    phone: userRow.phone,
    country: userRow.country,
    role: userRow.role as AdminUserDetail['role'],
    status: (accessRow?.status as AdminUserDetail['status']) ?? 'trial',
    paidAccessUntil: accessRow?.paid_access_until ?? null,
    createdAt: userRow.created_at,
    activatedAt: userRow.activated_at,
    intakeCompletedAt: userRow.intake_completed_at,
    onboardingFacts: facts.filter((f) => f.source === 'intake'),
    inferredFacts: facts.filter((f) => f.source !== 'intake'),
  };
}

export interface TokenSpenderRow {
  userId: string;
  email: string;
  fullName: string | null;
  tokens: number;
}

const TOP_SPENDERS_LIMIT = 10;

// Backs the Token usage page's bar chart. token_usage has one row per
// mentor turn (recordTokenUsage), never a per-user running total, so
// there's no column to sort/limit on directly -- at this user base size,
// pulling every row and summing in memory is simpler than standing up a
// materialized view or RPC just for a top-10 list.
export async function getTopTokenSpenders(): Promise<TokenSpenderRow[]> {
  const supabase = createServiceClient();
  const { data: usageRows, error } = await supabase.from('token_usage').select('user_id, tokens');
  if (error) throw new Error(`top token spenders: ${error.message}`);

  const totalsByUser = new Map<string, number>();
  for (const row of usageRows ?? []) {
    totalsByUser.set(row.user_id, (totalsByUser.get(row.user_id) ?? 0) + row.tokens);
  }
  if (totalsByUser.size === 0) return [];

  const topUserIds = Array.from(totalsByUser.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, TOP_SPENDERS_LIMIT)
    .map(([userId]) => userId);

  const { data: userRows, error: usersError } = await supabase
    .from('users')
    .select('id, email, full_name')
    .in('id', topUserIds);
  if (usersError) throw new Error(`top token spenders: ${usersError.message}`);

  const userById = new Map((userRows ?? []).map((u) => [u.id, u]));
  // Re-sorted by the same totalsByUser order rather than trusting the
  // `in` query's own row order, which Postgres doesn't guarantee matches
  // the id list's order.
  return topUserIds.map((userId) => {
    const u = userById.get(userId);
    return {
      userId,
      email: u?.email ?? 'Unknown',
      fullName: u?.full_name ?? null,
      tokens: totalsByUser.get(userId) ?? 0,
    };
  });
}

export interface AdminConversationUser {
  id: string;
  email: string;
  fullName: string | null;
  messageCount: number;
}

// Backs the Conversations page's user picker -- only users who've
// actually sent at least one mentor message, newest-active first, so the
// list is "who's there to read" rather than every signed-up user.
export async function getAdminConversationUsers(): Promise<AdminConversationUser[]> {
  const supabase = createServiceClient();
  const { data: messageRows, error } = await supabase
    .from('messages')
    .select('user_id, created_at')
    .order('created_at', { ascending: false });
  if (error) throw new Error(`admin conversation users: ${error.message}`);

  const countByUser = new Map<string, number>();
  const lastActiveByUser = new Map<string, string>();
  for (const row of messageRows ?? []) {
    countByUser.set(row.user_id, (countByUser.get(row.user_id) ?? 0) + 1);
    if (!lastActiveByUser.has(row.user_id)) lastActiveByUser.set(row.user_id, row.created_at);
  }
  if (countByUser.size === 0) return [];

  const { data: userRows, error: usersError } = await supabase
    .from('users')
    .select('id, email, full_name')
    .in('id', Array.from(countByUser.keys()));
  if (usersError) throw new Error(`admin conversation users: ${usersError.message}`);

  return (userRows ?? [])
    .map((row) => ({
      id: row.id,
      email: row.email,
      fullName: row.full_name,
      messageCount: countByUser.get(row.id) ?? 0,
    }))
    .sort(
      (a, b) =>
        (lastActiveByUser.get(b.id) ?? '').localeCompare(lastActiveByUser.get(a.id) ?? '')
    );
}
