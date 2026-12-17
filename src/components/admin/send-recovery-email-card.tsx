'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  getCheckoutRecovery1EmailPreviewHtml,
  sendCheckoutRecovery1Email,
} from '@/lib/actions/recovery-email-actions';
import type { AdminLeadRow } from '@/lib/actions/admin-actions';

// Manual, one-at-a-time send -- not an automation. Leads list is already
// filtered to unconverted ones (converted/paid leads shouldn't get a
// "you almost ordered" email).
export function SendRecoveryEmailCard({ leads }: { leads: AdminLeadRow[] }) {
  const [leadId, setLeadId] = useState<string | undefined>(undefined);
  // Keyed to the lead it was rendered for, so switching leads shows a
  // loading state (preview.leadId !== leadId) without a separate loading
  // flag that would need setting synchronously inside the effect.
  const [preview, setPreview] = useState<{ leadId: string; html: string; subject: string } | null>(null);
  // The editable subject shown in the input -- seeded from the default
  // each time a new lead's preview loads, but left alone after that so
  // typing isn't clobbered by anything re-running this effect.
  const [subject, setSubject] = useState('');
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!leadId) return;
    let cancelled = false;
    getCheckoutRecovery1EmailPreviewHtml(leadId)
      .then(({ html, subject: defaultSubject }) => {
        if (!cancelled) {
          setPreview({ leadId, html, subject: defaultSubject });
          setSubject(defaultSubject);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          toast('Could not load preview', {
            description: err instanceof Error ? err.message : 'Unknown error',
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [leadId]);

  const isLoadingPreview = Boolean(leadId) && preview?.leadId !== leadId;

  async function handleClick() {
    if (!leadId) return;
    setPending(true);
    try {
      const result = await sendCheckoutRecovery1Email(leadId, subject);
      if (result.status === 'sent') {
        toast('Email sent', { description: 'Recovery email 1 sent via Resend.' });
      } else {
        toast('Could not send', { description: result.message });
      }
    } catch (err) {
      toast('Could not send', { description: err instanceof Error ? err.message : 'Unknown error' });
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <Select value={leadId} onValueChange={setLeadId}>
          <SelectTrigger className="w-72">
            <SelectValue placeholder="Pick a lead" />
          </SelectTrigger>
          <SelectContent>
            {leads.map((lead) => (
              <SelectItem key={lead.id} value={lead.id}>
                {lead.name ?? lead.email} &middot; {lead.email}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button size="sm" onClick={handleClick} disabled={pending || !leadId}>
          {pending ? 'Sending…' : 'Send recovery email 1'}
        </Button>

        <Button
          size="sm"
          variant="outline"
          disabled={!preview || preview.leadId !== leadId}
          onClick={() => {
            if (!preview) return;
            navigator.clipboard.writeText(preview.html);
            toast('Copied', { description: 'Paste this into Hostinger’s HTML/source view.' });
          }}
        >
          Copy HTML
        </Button>
      </div>

      {leadId && (
        <div className="overflow-hidden rounded-lg border bg-muted">
          {isLoadingPreview ? (
            <p className="p-4 text-sm text-muted-foreground">Loading preview…</p>
          ) : preview ? (
            <>
              <div className="flex items-center gap-2 border-b bg-background px-4 py-2">
                <span className="text-sm text-muted-foreground">Subject:</span>
                <Input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="h-8 flex-1 text-sm"
                />
              </div>
              <iframe
                key={leadId}
                srcDoc={preview.html}
                sandbox=""
                title="Recovery email preview"
                className="h-[800px] w-full bg-white"
              />
            </>
          ) : null}
        </div>
      )}
    </div>
  );
}
