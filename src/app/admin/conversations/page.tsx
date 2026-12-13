import { ConversationViewer } from '@/components/admin/conversation-viewer';
import { ConversationUserPicker } from '@/components/admin/conversation-user-picker';
import { getAdminConversationUsers } from '@/lib/actions/admin-actions';
import { getMentorMessages } from '@/lib/actions/mentor-messages-actions';

// Read-only: ConversationViewer reuses the exact same message renderer
// the mentor page itself uses (ConversationMessages), so a transcript
// here looks exactly like what the user actually saw -- same tool-result
// cards (photos, videos, pricing calculator), not a plain-text
// transcript. The like/dislike buttons it renders are harmless to click
// here by accident: that PATCH route is RLS-scoped to auth.uid() =
// user_id (see api/mentor/messages/[id]/reaction/route.ts), so an admin
// viewing someone else's conversation just updates zero rows, never the
// real user's own reaction.
export default async function AdminConversationsPage({
  searchParams,
}: {
  searchParams: Promise<{ userId?: string }>;
}) {
  const { userId } = await searchParams;
  const users = await getAdminConversationUsers();
  const messages = userId ? await getMentorMessages(userId) : [];
  const selectedUser = users.find((u) => u.id === userId) ?? null;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold">Conversations</h1>

      <ConversationUserPicker users={users} selectedUserId={userId ?? null} />

      {!userId ? (
        <p className="text-sm text-muted-foreground">Pick a user above to read their conversation.</p>
      ) : messages.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {selectedUser ? `${selectedUser.email} has no messages.` : 'No messages found.'}
        </p>
      ) : (
        <div className="rounded-xl bg-muted/30 p-4">
          <ConversationViewer messages={messages} />
        </div>
      )}
    </div>
  );
}
