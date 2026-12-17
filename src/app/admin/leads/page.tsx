import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { formatNaira } from '@/components/ui/naira-sign';
import { RecoverPaymentButton } from '@/components/admin/recover-payment-button';
import { BackfillCheckoutAmountsButton } from '@/components/admin/backfill-checkout-amounts-button';
import { BrevoTestLab } from '@/components/admin/brevo-test-lab';
import { SendRecoveryEmailCard } from '@/components/admin/send-recovery-email-card';
import { getAdminLeadsList, getUnrecordedPaystackPayments } from '@/lib/actions/admin-actions';
import { getBrevoListOptions } from '@/lib/actions/brevo-lab-actions';

const FUNNEL_STAGE_LABELS: Record<string, string> = {
  email_captured: 'Email captured',
  checkout_started: 'Checkout started',
  payment_failed: 'Payment failed',
  abandoned: 'Abandoned',
  paid: 'Paid',
  converted: 'Converted',
};

const FUNNEL_STAGE_BADGE_VARIANT: Record<string, 'default' | 'secondary' | 'outline' | 'destructive'> = {
  email_captured: 'outline',
  checkout_started: 'secondary',
  payment_failed: 'destructive',
  abandoned: 'destructive',
  paid: 'default',
  converted: 'default',
};

function formatNairaAmount(kobo: number): React.ReactNode {
  return formatNaira(`₦${(kobo / 100).toLocaleString('en-US')}`);
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default async function AdminLeadsPage() {
  const [leads, unrecorded, brevoLists] = await Promise.all([
    getAdminLeadsList(),
    getUnrecordedPaystackPayments(),
    getBrevoListOptions(),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold">Leads</h1>

      <Card>
        <CardHeader>
          <CardTitle>Send recovery email</CardTitle>
          <CardDescription>
            Sends &quot;email 1&quot; of the checkout-recovery sequence via Resend, from Chima&apos;s
            address, to one lead at a time.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SendRecoveryEmailCard
            leads={leads.filter((lead) => lead.funnelStage !== 'paid' && lead.funnelStage !== 'converted')}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Brevo test lab</CardTitle>
          <CardDescription>
            Add one of your own test addresses to a Brevo list to fire whatever automation
            triggers on it -- never touches the real leads table.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <BrevoTestLab lists={brevoLists} />
        </CardContent>
      </Card>

      {unrecorded.length > 0 && (
        <Card className="ring-destructive/30">
          <CardHeader>
            <CardTitle>Unrecorded Paystack payments</CardTitle>
            <CardDescription>
              Successful on Paystack in the last 30 days, with no matching payment here --
              usually a buyer whose browser never made it back to the checkout callback.
            </CardDescription>
          </CardHeader>
          <CardContent className="gap-2">
            {unrecorded.map((txn) => (
              <div
                key={txn.reference}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-muted px-3 py-2"
              >
                <div>
                  <p className="text-sm font-medium">{txn.customerEmail ?? 'Unknown email'}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatNairaAmount(txn.amountKobo)} &middot; {txn.reference}
                    {txn.paidAt ? ` · ${formatDate(txn.paidAt)}` : ''}
                  </p>
                </div>
                {txn.customerEmail ? (
                  <RecoverPaymentButton email={txn.customerEmail} paymentReference={txn.reference} />
                ) : (
                  <span className="text-xs text-muted-foreground">No email -- recover manually</span>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <CardTitle>All leads</CardTitle>
          <BackfillCheckoutAmountsButton />
        </CardHeader>
        <CardContent className="overflow-x-auto px-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th className="px-(--card-spacing) py-2 font-medium">Name</th>
                <th className="px-(--card-spacing) py-2 font-medium">Email</th>
                <th className="px-(--card-spacing) py-2 font-medium">Phone</th>
                <th className="px-(--card-spacing) py-2 font-medium">Stage</th>
                <th className="px-(--card-spacing) py-2 font-medium">Would&apos;ve paid</th>
                <th className="px-(--card-spacing) py-2 font-medium">Created</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((lead) => (
                <tr key={lead.id} className="border-b last:border-0">
                  <td className="px-(--card-spacing) py-2">{lead.name ?? '—'}</td>
                  <td className="px-(--card-spacing) py-2">{lead.email}</td>
                  <td className="px-(--card-spacing) py-2">{lead.phone ?? '—'}</td>
                  <td className="px-(--card-spacing) py-2">
                    <Badge variant={FUNNEL_STAGE_BADGE_VARIANT[lead.funnelStage]}>
                      {FUNNEL_STAGE_LABELS[lead.funnelStage] ?? lead.funnelStage}
                    </Badge>
                  </td>
                  <td className="px-(--card-spacing) py-2">
                    {lead.lastCheckoutAmountKobo == null ? (
                      '—'
                    ) : (
                      <>
                        {formatNairaAmount(lead.lastCheckoutAmountKobo)}
                        {lead.lastCheckoutPlanLabel ? (
                          <span className="text-muted-foreground"> &middot; {lead.lastCheckoutPlanLabel}</span>
                        ) : null}
                      </>
                    )}
                  </td>
                  <td className="px-(--card-spacing) py-2">{formatDate(lead.createdAt)}</td>
                </tr>
              ))}
              {leads.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-(--card-spacing) py-6 text-center text-muted-foreground">
                    No leads yet.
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
