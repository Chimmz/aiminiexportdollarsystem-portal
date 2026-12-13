'use client';

import type { AppMessage } from '@/app/api/mentor/chat/route';
import { ConversationMessages } from '@/app/dashboard/mentor/_components/conversation-messages';

// ConversationMessages takes several callback props (onPanelToggle,
// onSendMessage, onRegenerate) that only make sense for the live, client-
// side mentor page -- harmless to no-op here, but they have to be defined
// INSIDE a Client Component. The admin Conversations page itself is a
// Server Component ("Event handlers cannot be passed to Client Component
// props" -- a function built server-side can't cross that boundary),
// so this one-purpose wrapper exists just to supply them from the client
// side instead, passing through only the plain, serializable `messages`
// data the server page actually fetched.
export function ConversationViewer({ messages }: { messages: AppMessage[] }) {
  return (
    <ConversationMessages
      messages={messages}
      showLoadingIndicator={false}
      onPanelToggle={() => {}}
      onSendMessage={() => {}}
      savedPriceQuotes={{}}
      regenerateMessageId={null}
      onRegenerate={() => {}}
    />
  );
}
