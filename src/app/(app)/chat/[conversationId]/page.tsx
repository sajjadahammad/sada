'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { IconRail } from '@/components/layout/IconRail';
import { ConversationList } from '@/features/chat/ConversationList';
import { ChatHeader } from '@/features/chat/ChatHeader';
import { UserMessage } from '@/features/chat/UserMessage';
import { AssistantMessage } from '@/features/chat/AssistantMessage';
import { Composer } from '@/features/chat/Composer';
import { useAgentRunDemo } from '@/features/chat/useAgentRunDemo';
import { mockConversations } from '@/mocks/conversations';

export default function ConversationDetailPage() {
  const params = useParams();
  const conversationId = (params?.conversationId as string) || 'c1';

  const {
    decision,
    isThinking,
    isTyping,
    isAnswered,
    showApproval,
    steps,
    proposed,
    approve,
    reject,
    replay,
  } = useAgentRunDemo({ autoplay: true });

  const currentConvo = mockConversations.find((c) => c.id === conversationId) || mockConversations[0];

  return (
    <div
      data-sada="1"
      className="w-full min-h-screen bg-bg text-ink font-ui flex flex-col md:flex-row overflow-x-hidden"
    >
      <IconRail currentRoute="chat" className="hidden md:flex" />

      <ConversationList
        conversations={mockConversations}
        activeId={conversationId}
        className="hidden lg:flex"
      />

      <main className="flex-1 basis-140 min-w-0 flex flex-col min-h-screen">
        <ChatHeader title={currentConvo.title} onReplay={replay} />

        <div className="flex-1 w-full max-w-215 mx-auto box-border p-7 px-6 sm:px-9 flex flex-col gap-5.5 overflow-y-auto">
          <UserMessage />

          <AssistantMessage
            isThinking={isThinking}
            isTyping={isTyping}
            isAnswered={isAnswered}
            showApproval={showApproval}
            steps={steps}
            proposed={proposed}
            decision={decision}
            onApprove={approve}
            onReject={reject}
            onReplay={replay}
          />
        </div>

        <Composer />
      </main>
    </div>
  );
}
