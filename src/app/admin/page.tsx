import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatNaira } from '@/components/ui/naira-sign';
import { TrendLineChart } from '@/components/charts/trend-line-chart';
import { getOverviewStats, getOverviewTimeline } from '@/lib/actions/admin-actions';
import { formatPlanPrice } from '@/lib/utils/plan-utils';

const FUNNEL_STAGE_LABELS: Record<string, string> = {
  email_captured: 'Email captured',
  checkout_started: 'Checkout started',
  payment_failed: 'Payment failed',
  abandoned: 'Abandoned',
  paid: 'Paid',
  converted: 'Converted',
};

// Fixed display order, not however funnelCounts happens to iterate --
// this reads left-to-right as the actual funnel progression.
const FUNNEL_STAGE_ORDER = [
  'email_captured',
  'checkout_started',
  'payment_failed',
  'abandoned',
  'paid',
  'converted',
];

function StatTile({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <Card size="sm">
      <CardContent className="gap-1">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-2xl font-semibold">{value}</p>
      </CardContent>
    </Card>
  );
}

export default async function AdminOverviewPage() {
  const [stats, timeline] = await Promise.all([getOverviewStats(), getOverviewTimeline()]);

  const revenueData = timeline.map((p) => ({ date: p.date, value: p.revenueKobo / 100 }));
  const signupsData = timeline.map((p) => ({ date: p.date, value: p.signups }));

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold">Overview</h1>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <StatTile label="Total users" value={stats.totalUsers} />
        <StatTile label="Trial + active" value={stats.engagedUsers} />
        <StatTile label="Total revenue" value={formatNaira(formatPlanPrice(stats.totalRevenueKobo))} />
        <StatTile
          label="Lifetime tokens used"
          value={stats.lifetimeTokensUsed.toLocaleString('en-US')}
        />
        <StatTile
          label="Order bump rate"
          value={stats.bumpRatePercent === null ? '—' : `${stats.bumpRatePercent}%`}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Revenue, last 30 days</CardTitle>
          </CardHeader>
          <CardContent>
            <TrendLineChart data={revenueData} seriesLabel="Revenue" valueFormat="currency" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Signups, last 30 days</CardTitle>
          </CardHeader>
          <CardContent>
            <TrendLineChart data={signupsData} seriesLabel="Signups" />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Leads by funnel stage</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {FUNNEL_STAGE_ORDER.map((stage) => (
              <div key={stage} className="rounded-lg bg-muted px-3 py-2">
                <p className="text-xs text-muted-foreground">{FUNNEL_STAGE_LABELS[stage]}</p>
                <p className="text-lg font-semibold">{stats.funnelCounts[stage] ?? 0}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
