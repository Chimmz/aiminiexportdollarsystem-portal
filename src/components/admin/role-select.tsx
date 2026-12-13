'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { updateUserRole } from '@/lib/actions/admin-actions';

const ROLES = ['user', 'staff', 'admin'] as const;

export function RoleSelect({
  userId,
  role,
}: {
  userId: string;
  role: 'user' | 'staff' | 'admin';
}) {
  const [pending, setPending] = useState(false);
  const router = useRouter();

  async function handleChange(value: string) {
    setPending(true);
    const result = await updateUserRole(userId, value as (typeof ROLES)[number]);
    setPending(false);
    if (result.status === 'error') {
      toast('Could not update role', { description: result.message });
      return;
    }
    router.refresh();
  }

  return (
    <Select value={role} onValueChange={handleChange} disabled={pending}>
      <SelectTrigger size="sm" className="w-28">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {ROLES.map((r) => (
          <SelectItem key={r} value={r}>
            {r}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
