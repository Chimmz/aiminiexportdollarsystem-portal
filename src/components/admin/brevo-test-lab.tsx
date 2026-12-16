'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { addTestEmailToBrevoList, type BrevoListOption } from '@/lib/actions/brevo-lab-actions';

// +tag addresses didn't actually deliver -- plain inboxes only.
const TEST_EMAILS = ['chimaorji25@gmail.com', 'chimarokemorji@gmail.com'];

export function BrevoTestLab({ lists }: { lists: BrevoListOption[] }) {
  const [email, setEmail] = useState<string | undefined>(undefined);
  const [listId, setListId] = useState<string | undefined>(undefined);
  const [pending, setPending] = useState(false);

  async function handleClick() {
    if (!email || !listId) return;
    setPending(true);
    try {
      await addTestEmailToBrevoList(email, Number(listId));
      toast('Added to list', { description: `${email} added -- check the automation.` });
    } catch (err) {
      toast('Could not add to list', {
        description: err instanceof Error ? err.message : 'Unknown error',
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Select value={email} onValueChange={setEmail}>
        <SelectTrigger className="w-64">
          <SelectValue placeholder="Test email" />
        </SelectTrigger>
        <SelectContent>
          {TEST_EMAILS.map((addr) => (
            <SelectItem key={addr} value={addr}>
              {addr}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={listId} onValueChange={setListId}>
        <SelectTrigger className="w-56">
          <SelectValue placeholder="Brevo list" />
        </SelectTrigger>
        <SelectContent>
          {lists.map((list) => (
            <SelectItem key={list.id} value={String(list.id)}>
              {list.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Button size="sm" onClick={handleClick} disabled={pending || !email || !listId}>
        {pending ? 'Adding…' : 'Add to list'}
      </Button>
    </div>
  );
}
