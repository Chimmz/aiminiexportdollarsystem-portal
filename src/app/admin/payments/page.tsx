import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatNaira } from '@/components/ui/naira-sign';
import { getAdminPaymentsList } from '@/lib/actions/admin-actions';

const STATUS_BADGE_VARIANT: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  success: 'default',
  pending: 'secondary',
  failed: 'destructive',
  abandoned: 'outline',
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function channelLabel(channel: string | null, bank: string | null, cardType: string | null): string {
  if (!channel) return '—';
  const detail = cardType ?? bank;
  return detail ? `${channel} (${detail})` : channel;
}

export default async function AdminPaymentsPage() {
  const payments = await getAdminPaymentsList();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold">Payments</h1>

      <Card>
        <CardHeader>
          <CardTitle>{payments.length} payments</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto px-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th className="px-(--card-spacing) py-2 font-medium">Payer</th>
                <th className="px-(--card-spacing) py-2 font-medium">Plan</th>
                <th className="px-(--card-spacing) py-2 font-medium">Amount</th>
                <th className="px-(--card-spacing) py-2 font-medium">Gateway</th>
                <th className="px-(--card-spacing) py-2 font-medium">Method</th>
                <th className="px-(--card-spacing) py-2 font-medium">Status</th>
                <th className="px-(--card-spacing) py-2 font-medium">Paid</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id} className="border-b last:border-0">
                  <td className="px-(--card-spacing) py-2">
                    <p>{p.payerName ?? '—'}</p>
                    <p className="text-xs text-muted-foreground">{p.payerEmail ?? '—'}</p>
                  </td>
                  <td className="px-(--card-spacing) py-2">{p.planLabel}</td>
                  <td className="px-(--card-spacing) py-2">
                    {formatNaira(`₦${(p.amountKobo / 100).toLocaleString('en-US')}`)}
                  </td>
                  <td className="px-(--card-spacing) py-2">{p.gateway}</td>
                  <td className="px-(--card-spacing) py-2">{channelLabel(p.channel, p.bank, p.cardType)}</td>
                  <td className="px-(--card-spacing) py-2">
                    <Badge variant={STATUS_BADGE_VARIANT[p.status]}>{p.status}</Badge>
                  </td>
                  <td className="px-(--card-spacing) py-2">{p.paidAt ? formatDate(p.paidAt) : '—'}</td>
                </tr>
              ))}
              {payments.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-(--card-spacing) py-6 text-center text-muted-foreground">
                    No payments yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
