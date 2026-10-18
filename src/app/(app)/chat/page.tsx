'use client';

import React from 'react';
import { IconRail } from '@/components/layout/IconRail';
import { ConversationList } from '@/features/chat/ConversationList';
import { ChatHeader } from '@/features/chat/ChatHeader';
import { UserMessage } from '@/features/chat/UserMessage';
import { AssistantMessage } from '@/features/chat/AssistantMessage';
import { Composer } from '@/features/chat/Composer';
import { useAgentRunDemo } from '@/features/chat/useAgentRunDemo';
import { mockConversations } from '@/mocks/conversations';

export default function ChatPage() {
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

  return (
    <div
      data-sada="1"
      className="w-full min-h-screen bg-bg text-ink font-ui flex flex-col md:flex-row overflow-x-hidden"
    >
      {/* 84px Hero Icon Rail */}
      <IconRail currentRoute="chat" className="hidden md:flex" />

      {/* 280px Conversation List */}
      <ConversationList
        conversations={mockConversations}
        activeId="c1"
        className="hidden lg:flex"
      />

      {/* Main Chat Flow Area */}
      <main className="flex-1 basis-140 min-w-0 flex flex-col min-h-screen">
        <ChatHeader onReplay={replay} />

        {/* Message Stream */}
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

        {/* Message Composer */}
        <Composer />
      </main>
    </div>
  );
}
