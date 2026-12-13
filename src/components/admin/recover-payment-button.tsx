'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { recoverMissedSalesSitePayment } from '@/lib/actions/sales-site-recovery-actions';

// One click from the reconciliation panel (leads/page.tsx) -- email and
// reference are already known from the Paystack transaction itself, so
// there's nothing to type in, just a confirmation that this specific
// charge should be credited.
export function RecoverPaymentButton({
  email,
  paymentReference,
}: {
  email: string;
  paymentReference: string;
}) {
  const [pending, setPending] = useState(false);
  const router = useRouter();

  async function handleClick() {
    setPending(true);
    try {
      const result = await recoverMissedSalesSitePayment({ email, paymentReference });
      if (result.status === 'recovered') {
        toast('Payment recovered', {
          description: result.emailSent
            ? 'Lead and payment recorded; receipt email sent.'
            : 'Lead and payment recorded, but the receipt email failed to send.',
        });
        router.refresh();
      } else if (result.status === 'already_recorded') {
        toast('Already recorded', { description: 'This payment was already in the database.' });
        router.refresh();
      } else if (result.status === 'email_mismatch') {
        toast('Email mismatch', {
          description: `Paystack has this charge under ${result.paystackEmail}, not ${email}.`,
        });
      } else if (result.status === 'amount_not_recognized') {
        toast('Amount not recognized', {
          description: `₦${(result.amountKobo / 100).toLocaleString('en-US')} doesn't match any known plan or plan+add-on combination.`,
        });
      } else if (result.status === 'not_successful') {
        toast('Not a successful charge', { description: `Paystack status: ${result.paystackStatus}` });
      } else {
        toast('Could not recover payment', { description: result.message });
      }
    } catch (err) {
      toast('Could not recover payment', {
        description: err instanceof Error ? err.message : 'Unknown error',
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <Button size="sm" onClick={handleClick} disabled={pending}>
      {pending ? 'Recovering…' : 'Recover'}
    </Button>
  );
}
