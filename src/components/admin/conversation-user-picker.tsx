'use client';

import { useRouter } from 'next/navigation';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { AdminConversationUser } from '@/lib/actions/admin-actions';

export function ConversationUserPicker({
  users,
  selectedUserId,
}: {
  users: AdminConversationUser[];
  selectedUserId: string | null;
}) {
  const router = useRouter();

  return (
    <Select
      value={selectedUserId ?? undefined}
      onValueChange={(userId) => router.push(`/admin/conversations?userId=${userId}`)}
    >
      <SelectTrigger className="w-72">
        <SelectValue placeholder="Pick a user's conversation" />
      </SelectTrigger>
      <SelectContent>
        {users.map((user) => (
          <SelectItem key={user.id} value={user.id}>
            {(user.fullName ?? user.email)} &middot; {user.messageCount} messages
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
