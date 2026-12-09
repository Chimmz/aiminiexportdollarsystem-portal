import type { JSONValue, ModelMessage } from 'ai';
import { summarizeContactsForModel, type ContactCard } from '@/lib/utils/contacts-utils';
import { getCachedUserAccessTier } from '@/lib/actions/user-actions';
import type { AccessStatus } from '@/lib/utils/user-utils';
import {
  getLifetimeTokenUsage,
  getRollingWindowTokenUsage,
} from '@/lib/actions/token-usage-actions';
import {
  ACCESS_EXPIRED_MESSAGE,
  TRIAL_BUDGET_EXHAUSTED_MESSAGE,
  USAGE_CEILING_EXHAUSTED_MESSAGE,
} from '@/lib/utils/access-messages';
import {
  RATE_LIMIT_TOKENS_PAID,
  RATE_LIMIT_TOKENS_TRIAL,
  RATE_LIMIT_WINDOW_HOURS,
  TRIAL_TOKEN_BUDGET,
  USAGE_CEILING_TOKENS_PAID,
  USAGE_CEILING_WINDOW_HOURS,
} from '@/lib/mentor/limits';

// Swaps a searchContacts tool result's real ContactCard[] (names, phones,
// emails, prices) out for a small summary before it's sent to the model
// on any step after the call -- see summarizeContactsForModel's own
// comment for why: telling the model not to repeat the contacts in text
// wasn't reliable enough on its own with a cheaper model, so this removes
// its ability to, instead of only asking it not to. Never touches the UI:
// mentor-chat-client.tsx reads the full cards straight off the
// tool-output-available stream event, which already fired before this
// ever runs.
export function redactSearchContactsOutputs(messages: ModelMessage[]): ModelMessage[] {
  return messages.map((message) => {
    if (message.role !== 'tool') return message;
    return {
      ...message,
      content: message.content.map((part) => {
        if (part.type !== 'tool-result' || part.toolName !== 'searchContacts')
          return part;
        if (part.output.type !== 'json') return part;

        const value = part.output.value as { contacts?: unknown; [key: string]: unknown };
        if (!Array.isArray(value.contacts)) return part;

        const { contacts, ...rest } = value as { contacts: ContactCard[] };
        return {
          ...part,
          output: {
            ...part.output,
            value: {
              ...rest,
              contacts: summarizeContactsForModel(contacts),
            } as unknown as JSONValue,
          },
        };
      }),
    };
  });
}

// A narrow, deterministic backstop under config.ts's prompt-level "call
// searchKb before answering any export question" rule -- not a
// replacement for it, since this list is nowhere near a full export
// vocabulary. It exists because the one failure mode actually observed
// live, twice, was the model answering a regulatory/compliance acronym
// question (NAFDAC specifically) straight from memory, confidently and
// wrongly, without calling the tool at all -- restating the prompt rule
// a second time did not fix it (see this project's own
// feedback_tool_ordering_deterministic memory: a model's eagerness to
// skip a tool call for something it "already knows" is a recurring
// failure, not a one-off, and prompt text alone doesn't reliably stop
// it). This catches exactly that narrow, high-confidence class of
// question and forces the call in code, where prompt wording can't be
// second-guessed by the model. route.ts only applies this on the first
// step of a turn (via prepareStep's stepNumber), so it still lets the
// model call something else first on a later step if it needs to.
const REGULATORY_KEYWORD_PATTERN =
  /\b(nafdac|fda|cac|nepc|son|scuml|nxp|duns|haccp|iso\s?22000|export\s+licen[sc]e|export\s+permit|certificate\s+of\s+(origin|inspection)|customs|trademark|tax\s+clearance|tin)\b/i;

export function looksRegulatory(text: string): boolean {
  return REGULATORY_KEYWORD_PATTERN.test(text);
}

// "a few minutes" / "N minutes" / "N hours" -- deliberately this coarse,
// never an exact countdown. The point is to tell someone roughly when to
// come back, not to expose the underlying token mechanics (see
// TRIAL_TOKEN_BUDGET's own comment on why the actual numbers stay
// hidden).
function formatRetryAfter(seconds: number): string {
  if (seconds < 60) return 'a few minutes';
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'}`;
  const hours = Math.ceil(minutes / 60);
  return `${hours} hour${hours === 1 ? '' : 's'}`;
}

// The gate route.ts runs before ever calling streamText -- three
// independent checks, not one (see config.ts's TRIAL_TOKEN_BUDGET/
// RATE_LIMIT_*/USAGE_CEILING_* comments for why they're separate):
//
// 1. A trial user's lifetime token budget, which never resets -- once
//    it's gone, upgrading is the only way to keep chatting.
// 2. A paid user's 30-day outlier usage ceiling (USAGE_CEILING_* in
//    limits.ts) -- sized to only ever catch genuine outliers, never
//    typical bursty studying, so this should be rare in practice. 402,
//    like the trial case, since "wait it out" would be misleading at a
//    30-day window -- renewing early is the real way out.
// 3. A rolling-window abuse rate limit, which applies to trial AND paid
//    users alike and does reset once the oldest usage inside the window
//    ages out. Checked last since it's the least specific signal -- a
//    user already caught by #2 shouldn't be told to just "try again in
//    3 hours" when the real ceiling they hit won't lift that soon.
//
// An 'expired' user (trial budget exhausted in a previous request, or a
// paid access period that's lapsed) is blocked outright, before any
// check runs -- there's nothing to rate-limit for someone who shouldn't
// be chatting at all. `response` is null when the request should proceed.
//
// Also returns the resolved tier itself -- route.ts needs it again right
// after this to size lib/mentor/working-memory.ts's recent/reranked
// windows (WORKING_MEMORY_LIMITS is keyed by 'trial' | 'active'), and
// getCachedUserAccessTier is a plain cached query, not React-cache()'d,
// so handing the value back here is what saves that second round trip
// rather than calling it again.
export async function checkMentorChatLimits(
  userId: string
): Promise<{ response: Response | null; tier: AccessStatus['status'] }> {
  const tier = await getCachedUserAccessTier(userId);

  if (tier === 'expired') {
    return { response: new Response(ACCESS_EXPIRED_MESSAGE, { status: 402 }), tier };
  }

  const [lifetimeTokens, usageCeiling, rateLimit] = await Promise.all([
    tier === 'trial' ? getLifetimeTokenUsage(userId) : Promise.resolve(0),
    tier === 'active'
      ? getRollingWindowTokenUsage(userId, USAGE_CEILING_WINDOW_HOURS)
      : Promise.resolve(null),
    getRollingWindowTokenUsage(userId, RATE_LIMIT_WINDOW_HOURS),
  ]);

  if (tier === 'trial' && lifetimeTokens >= TRIAL_TOKEN_BUDGET) {
    return { response: new Response(TRIAL_BUDGET_EXHAUSTED_MESSAGE, { status: 402 }), tier };
  }

  if (tier === 'active' && usageCeiling && usageCeiling.tokens >= USAGE_CEILING_TOKENS_PAID) {
    return {
      response: new Response(USAGE_CEILING_EXHAUSTED_MESSAGE, { status: 402 }),
      tier,
    };
  }

  const rateLimitCeiling =
    tier === 'active' ? RATE_LIMIT_TOKENS_PAID : RATE_LIMIT_TOKENS_TRIAL;

  if (rateLimit.tokens >= rateLimitCeiling) {
    const retryAfterSeconds = rateLimit.resetAt
      ? Math.max(0, Math.ceil((rateLimit.resetAt.getTime() - Date.now()) / 1000))
      : RATE_LIMIT_WINDOW_HOURS * 60 * 60;

    return {
      response: new Response(
        `You're sending messages faster than Eva can keep up with right now. Try again in ${formatRetryAfter(retryAfterSeconds)}.`,
        { status: 429, headers: { 'Retry-After': String(retryAfterSeconds) } }
      ),
      tier,
    };
  }

  return { response: null, tier };
}
