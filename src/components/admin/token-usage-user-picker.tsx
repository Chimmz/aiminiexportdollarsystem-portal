'use client';

import { useRouter } from 'next/navigation';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { AdminUserRow } from '@/lib/actions/admin-actions';

// Same push-to-querystring pattern as ConversationUserPicker, backed by
// every user (getAdminUsersList) rather than only those with
// conversations -- a user can spend tokens via searchContacts/searchKb
// turns well before they'd show up in the Conversations picker's own
// "has sent a message" filter... actually every token_usage row IS a
// mentor turn, so in practice the two lists end up identical; this picker
// stays on the full user list anyway so it never silently excludes
// someone if that ever changes.
export function TokenUsageUserPicker({
  users,
  selectedUserId,
}: {
  users: AdminUserRow[];
  selectedUserId: string | null;
}) {
  const router = useRouter();

  return (
    <Select
      value={selectedUserId ?? undefined}
      onValueChange={(userId) => router.push(`/admin/token-usage?userId=${userId}`)}
    >
      <SelectTrigger className="w-72">
        <SelectValue placeholder="Pick a user's spend over time" />
      </SelectTrigger>
      <SelectContent>
        {users.map((user) => (
          <SelectItem key={user.id} value={user.id}>
            {user.fullName ?? user.email}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
