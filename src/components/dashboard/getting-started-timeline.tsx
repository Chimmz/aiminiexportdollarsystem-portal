import Link from 'next/link';
import { BookOpenIcon, UsersIcon, MessageCircleIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Reinforces the guide -> bonuses -> Eva order the sales copy already
// promises, since nothing told buyers that order existed before now (see
// pdf-guide-receipt.tsx's matching "Suggested order" line, added at the
// same time -- this is the dashboard half of that same reinforcement).
// Always shown on dashboard-home-client.tsx, not just before a user's first
// message -- it's a standing reference (e.g. "which page has the buyer
// contacts again?"), not a one-time onboarding step to dismiss.
const STEPS = [
  {
    icon: BookOpenIcon,
    title: 'Read the first half of the guide',
    description: 'It walks you through picking a product and a market, enough to start.',
    href: '/dashboard/resources',
    cta: 'Open guide',
  },
  {
    icon: UsersIcon,
    title: 'Skim your bonus contacts',
    description: "Buyers, suppliers and shipping contacts, so you know what's already there.",
    href: '/dashboard/resources',
    cta: 'View contacts',
  },
  {
    icon: MessageCircleIcon,
    title: 'Start chatting with Eva',
    description: 'She picks up from wherever the guide leaves off.',
    href: '/dashboard/mentor',
    cta: 'Open chat',
  },
];

// Deliberately not a Card -- no border/box around this section at all, so
// it reads as part of the page rather than another bordered panel among
// the Card-heavy sections around it.
export function GettingStartedTimeline() {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-base font-semibold text-foreground">New here? Follow this order</h2>
        <p className="text-sm text-muted-foreground">
          A quick guide read, a glance at your bonuses, then Eva takes it from there.
        </p>
      </div>
      <ol>
        {STEPS.map((step, i) => (
          <li key={step.title} className="relative flex gap-4 pb-8 last:pb-0">
            {i < STEPS.length - 1 && (
              <span
                aria-hidden
                className="absolute left-[17px] top-9 bottom-0 border-l-2 border-dotted border-muted-foreground/50"
              />
            )}
            <span className="relative z-10 flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-primary-hover bg-primary text-sm font-bold text-primary-foreground">
              {i + 1}
            </span>
            <div className="flex flex-1 flex-col items-start justify-between gap-3 pt-1 sm:flex-row sm:items-center">
              <div>
                {/* The icon now sits in its own small rounded badge
                    (matching the number badge's visual language) instead
                    of floating bare before the text -- and the title is
                    its own span rather than a bare text node sharing the
                    flex row directly with the icon, so a title long enough
                    to wrap stays in its own column: a continuation line
                    lines up under the title's own first word, not back
                    under the icon. */}
                <p className="flex items-start gap-2 font-medium text-foreground">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <step.icon className="size-3.5" />
                  </span>
                  <span className="pt-0.5">{step.title}</span>
                </p>
                <p className="mt-0.5 text-sm text-muted-foreground">{step.description}</p>
              </div>
              <Button asChild size="sm" variant="outline" className="shrink-0">
                <Link href={step.href}>{step.cta}</Link>
              </Button>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
