'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { backfillLeadCheckoutAmounts } from '@/lib/actions/admin-actions';

// Re-runnable, not one-off -- mini-export-web's own checkout-initiation
// code still needs its own update to write last_checkout_amount_kobo
// going forward (this migration only added the columns), so new
// unresolved leads will keep landing with it null until that ships. This
// button stays useful until then, and is harmless to click again after.
export function BackfillCheckoutAmountsButton() {
  const [pending, setPending] = useState(false);
  const router = useRouter();

  async function handleClick() {
    setPending(true);
    try {
      const { backfilled, unmatched } = await backfillLeadCheckoutAmounts();
      if (backfilled === 0 && unmatched === 0) {
        toast('Nothing to backfill', { description: 'Every lead already has an amount.' });
      } else {
        toast('Backfill complete', {
          description: `${backfilled} lead${backfilled === 1 ? '' : 's'} filled in from Paystack${
            unmatched > 0 ? `, ${unmatched} had no matching transaction` : ''
          }.`,
        });
        router.refresh();
      }
    } catch (err) {
      toast('Backfill failed', {
        description: err instanceof Error ? err.message : 'Unknown error',
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <Button size="sm" variant="outline" onClick={handleClick} disabled={pending}>
      {pending ? 'Backfilling…' : 'Backfill amounts from Paystack'}
    </Button>
  );
}
