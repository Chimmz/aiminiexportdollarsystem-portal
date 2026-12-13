import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeftIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { getAdminUserDetail, type ProfileFact } from '@/lib/actions/admin-actions';

const STATUS_BADGE_VARIANT: Record<string, 'default' | 'secondary' | 'destructive'> = {
  trial: 'secondary',
  active: 'default',
  expired: 'destructive',
};

const SOURCE_LABEL: Record<ProfileFact['source'], string> = {
  intake: 'Onboarding',
  chat_extracted: 'AI-inferred',
  user_provided: 'User-added',
};

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function FactList({ facts, emptyLabel }: { facts: ProfileFact[]; emptyLabel: string }) {
  if (facts.length === 0) {
    return <p className="text-sm text-muted-foreground">{emptyLabel}</p>;
  }
  return (
    <div className="flex flex-col gap-2">
      {facts.map((fact) => (
        <div key={fact.factType} className="rounded-lg bg-muted px-3 py-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium">{fact.label}</p>
            <Badge variant="outline">{SOURCE_LABEL[fact.source]}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">{fact.value}</p>
          <p className="text-xs text-muted-foreground">
            {fact.confidence !== null ? `${Math.round(fact.confidence * 100)}% confidence · ` : ''}
            {formatDate(fact.updatedAt)}
          </p>
        </div>
      ))}
    </div>
  );
}

export default async function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getAdminUserDetail(id);
  if (!user) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          href="/admin/users"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeftIcon className="size-3.5" /> Back to users
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-semibold">{user.fullName ?? user.email}</h1>
        <Badge variant={STATUS_BADGE_VARIANT[user.status]}>{user.status}</Badge>
        <Badge variant="outline">{user.role}</Badge>
        <Link
          href={`/admin/conversations?userId=${user.id}`}
          className="text-sm text-primary underline-offset-4 hover:underline"
        >
          View conversations
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div>
              <p className="text-xs text-muted-foreground">Email</p>
              <p className="text-sm">{user.email}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Company</p>
              <p className="text-sm">{user.companyName ?? '—'}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Phone</p>
              <p className="text-sm">{user.phone ?? '—'}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Country</p>
              <p className="text-sm">{user.country ?? '—'}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Signed up</p>
              <p className="text-sm">{formatDate(user.createdAt)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Activated (first message)</p>
              <p className="text-sm">{formatDate(user.activatedAt)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Onboarding completed</p>
              <p className="text-sm">{formatDate(user.intakeCompletedAt)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Paid access until</p>
              <p className="text-sm">{formatDate(user.paidAccessUntil)}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Onboarding answers</CardTitle>
          <CardDescription>From the first-login intake survey.</CardDescription>
        </CardHeader>
        <CardContent>
          <FactList facts={user.onboardingFacts} emptyLabel="Hasn't completed onboarding yet." />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Profile facts</CardTitle>
          <CardDescription>Picked up by Eva during chats, or added manually by the user.</CardDescription>
        </CardHeader>
        <CardContent>
          <FactList facts={user.inferredFacts} emptyLabel="Nothing extracted yet." />
        </CardContent>
      </Card>
    </div>
  );
}
