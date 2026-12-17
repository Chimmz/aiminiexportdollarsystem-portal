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
  getMentorContactsTipEmailPreviewHtml,
  sendMentorContactsTipEmail,
} from '@/lib/actions/mentor-contacts-tip-email-actions';
import type { AdminUserRow } from '@/lib/actions/admin-actions';

// Manual, one-at-a-time send to any existing member -- mirrors
// SendRecoveryEmailCard (leads page) but for the users table.
export function SendMentorContactsTipEmailCard({ users }: { users: AdminUserRow[] }) {
  const [userId, setUserId] = useState<string | undefined>(undefined);
  // Keyed to the user it was rendered for, so switching users shows a
  // loading state (preview.userId !== userId) without a separate loading
  // flag that would need setting synchronously inside the effect.
  const [preview, setPreview] = useState<{ userId: string; html: string; subject: string } | null>(null);
  // The editable subject shown in the input -- seeded from the default
  // each time a new user's preview loads, but left alone after that so
  // typing isn't clobbered by anything re-running this effect.
  const [subject, setSubject] = useState('');
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    getMentorContactsTipEmailPreviewHtml(userId)
      .then(({ html, subject: defaultSubject }) => {
        if (!cancelled) {
          setPreview({ userId, html, subject: defaultSubject });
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
  }, [userId]);

  const isLoadingPreview = Boolean(userId) && preview?.userId !== userId;

  async function handleClick() {
    if (!userId) return;
    setPending(true);
    try {
      const result = await sendMentorContactsTipEmail(userId, subject);
      if (result.status === 'sent') {
        toast('Email sent', { description: 'Mentor contacts tip sent via Resend.' });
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
        <Select value={userId} onValueChange={setUserId}>
          <SelectTrigger className="w-72">
            <SelectValue placeholder="Pick a user" />
          </SelectTrigger>
          <SelectContent>
            {users.map((user) => (
              <SelectItem key={user.id} value={user.id}>
                {user.fullName ?? user.email} &middot; {user.email}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button size="sm" onClick={handleClick} disabled={pending || !userId}>
          {pending ? 'Sending…' : 'Send contacts tip'}
        </Button>

        <Button
          size="sm"
          variant="outline"
          disabled={!preview || preview.userId !== userId}
          onClick={() => {
            if (!preview) return;
            navigator.clipboard.writeText(preview.html);
            toast('Copied', { description: 'Paste this into Hostinger’s HTML/source view.' });
          }}
        >
          Copy HTML
        </Button>
      </div>

      {userId && (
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
                key={userId}
                srcDoc={preview.html}
                sandbox=""
                title="Mentor contacts tip email preview"
                className="h-[800px] w-full bg-white"
              />
            </>
          ) : null}
        </div>
      )}
    </div>
  );
}
