import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { RoleSelect } from '@/components/admin/role-select';
import { SendMentorContactsTipEmailCard } from '@/components/admin/send-mentor-contacts-tip-email-card';
import { getAdminUsersList } from '@/lib/actions/admin-actions';

const STATUS_BADGE_VARIANT: Record<string, 'default' | 'secondary' | 'destructive'> = {
  trial: 'secondary',
  active: 'default',
  expired: 'destructive',
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default async function AdminUsersPage() {
  const users = await getAdminUsersList();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold">Users</h1>

      <Card>
        <CardHeader>
          <CardTitle>Send mentor contacts tip</CardTitle>
          <CardDescription>
            Sends a one-off &quot;ask your AI mentor for real contacts&quot; tip via Resend, from
            Chima&apos;s address, to one user at a time.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SendMentorContactsTipEmailCard users={users} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{users.length} signed up</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto px-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th className="px-(--card-spacing) py-2 font-medium">Name</th>
                <th className="px-(--card-spacing) py-2 font-medium">Email</th>
                <th className="px-(--card-spacing) py-2 font-medium">Status</th>
                <th className="px-(--card-spacing) py-2 font-medium">Access until</th>
                <th className="px-(--card-spacing) py-2 font-medium">Role</th>
                <th className="px-(--card-spacing) py-2 font-medium">Signed up</th>
                <th className="px-(--card-spacing) py-2 font-medium">Conversations</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-b last:border-0">
                  <td className="px-(--card-spacing) py-2">
                    <Link
                      href={`/admin/users/${user.id}`}
                      className="text-primary underline-offset-4 hover:underline"
                    >
                      {user.fullName ?? user.email}
                    </Link>
                  </td>
                  <td className="px-(--card-spacing) py-2">{user.email}</td>
                  <td className="px-(--card-spacing) py-2">
                    <Badge variant={STATUS_BADGE_VARIANT[user.status]}>{user.status}</Badge>
                  </td>
                  <td className="px-(--card-spacing) py-2">
                    {user.paidAccessUntil ? formatDate(user.paidAccessUntil) : '—'}
                  </td>
                  <td className="px-(--card-spacing) py-2">
                    <RoleSelect userId={user.id} role={user.role} />
                  </td>
                  <td className="px-(--card-spacing) py-2">{formatDate(user.createdAt)}</td>
                  <td className="px-(--card-spacing) py-2">
                    {user.hasConversations ? (
                      <Link
                        href={`/admin/conversations?userId=${user.id}`}
                        className="text-primary underline-offset-4 hover:underline"
                      >
                        View
                      </Link>
                    ) : (
                      <span className="text-muted-foreground">None</span>
                    )}
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-(--card-spacing) py-6 text-center text-muted-foreground">
                    No users yet.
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
