import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TokenSpendBarChart } from '@/components/charts/token-spend-bar-chart';
import { TrendLineChart } from '@/components/charts/trend-line-chart';
import { TokenUsageUserPicker } from '@/components/admin/token-usage-user-picker';
import { getAdminUsersList, getTopTokenSpenders } from '@/lib/actions/admin-actions';
import { getTokenUsageTimeline } from '@/lib/actions/token-usage-actions';

export default async function AdminTokenUsagePage({
  searchParams,
}: {
  searchParams: Promise<{ userId?: string }>;
}) {
  const { userId } = await searchParams;

  const [topSpenders, users] = await Promise.all([getTopTokenSpenders(), getAdminUsersList()]);
  const timeline = userId ? await getTokenUsageTimeline(userId) : null;
  const selectedUser = users.find((u) => u.id === userId) ?? null;

  const barData = topSpenders.map((s) => ({ name: s.fullName ?? s.email, tokens: s.tokens }));
  const lineData = (timeline?.points ?? []).map((p) => ({ date: p.date, value: p.tokens }));

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold">Token usage</h1>

      <Card>
        <CardHeader>
          <CardTitle>Top 10 spenders, lifetime</CardTitle>
        </CardHeader>
        <CardContent>
          {barData.length === 0 ? (
            <p className="text-sm text-muted-foreground">No token usage recorded yet.</p>
          ) : (
            <TokenSpendBarChart data={barData} />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Spend over time, by user</CardTitle>
        </CardHeader>
        <CardContent className="gap-4">
          <TokenUsageUserPicker users={users} selectedUserId={userId ?? null} />

          {!userId ? (
            <p className="text-sm text-muted-foreground">Pick a user above to see their usage over time.</p>
          ) : lineData.every((p) => p.value === 0) ? (
            <p className="text-sm text-muted-foreground">
              {selectedUser ? `${selectedUser.email} has no token usage yet.` : 'No usage found.'}
            </p>
          ) : (
            <TrendLineChart data={lineData} seriesLabel="Tokens" className="h-64" />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
