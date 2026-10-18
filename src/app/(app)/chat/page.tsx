'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { IconRail } from '@/components/layout/IconRail';
import { ConversationList } from '@/features/chat/ConversationList';
import { ChatHeader } from '@/features/chat/ChatHeader';
import { UserMessage } from '@/features/chat/UserMessage';
import { AssistantMessage } from '@/features/chat/AssistantMessage';
import { Composer } from '@/features/chat/Composer';
import { useLiveAgentChat } from '@/features/chat/useLiveAgentChat';
import { mockConversations } from '@/mocks/conversations';

function ChatContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const selectedNoteId = searchParams.get('noteId') || '';

  const {
    isDemoMode,
    demoPhase,
    demoDecision,
    demoSteps,
    demoProposed,
    runDemo,
    messages,
    isThinking,
    isTyping,
    streamingText,
    currentSteps,
    currentCitations,
    currentApproval,
    sendMessage,
    handleApprove,
    handleReject,
  } = useLiveAgentChat({ selectedNoteId, initialQuery });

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
        <ChatHeader onReplay={runDemo} />

        {/* Message Stream */}
        <div className="flex-1 w-full max-w-215 mx-auto box-border p-7 px-6 sm:px-9 flex flex-col gap-5.5 overflow-y-auto">
          {/* Default Demo Run from sada.html */}
          {isDemoMode && messages.length === 0 && (
            <>
              <UserMessage />
              <AssistantMessage
                isThinking={demoPhase >= 1 && demoPhase <= 4}
                isTyping={demoPhase === 4}
                isAnswered={demoPhase >= 5}
                showApproval={demoPhase >= 6}
                steps={demoSteps}
                proposed={demoProposed}
                decision={demoDecision}
                onApprove={() => handleApprove()}
                onReject={() => handleReject()}
                onReplay={runDemo}
              />
            </>
          )}

          {/* Live Message History */}
          {messages.map((m) =>
            m.role === 'user' ? (
              <UserMessage key={m.id} message={m.content} meta={m.meta} />
            ) : (
              <AssistantMessage
                key={m.id}
                content={m.content}
                steps={m.steps}
                citations={m.citations}
                showApproval={!!m.approval}
                proposed={m.approval?.proposed}
                decision={m.approval?.decision}
                onApprove={() => handleApprove(m.approval?.id)}
                onReject={() => handleReject(m.approval?.id)}
                onReplay={runDemo}
              />
            )
          )}

          {/* Current Streaming Assistant Message */}
          {(!isDemoMode || messages.length > 0) &&
            (isThinking || isTyping || streamingText || currentSteps.length > 0) && (
              <AssistantMessage
                content={streamingText}
                isThinking={isThinking}
                isTyping={isTyping}
                isAnswered={!!streamingText}
                steps={currentSteps}
                citations={currentCitations}
                showApproval={!!currentApproval}
                proposed={currentApproval?.proposed}
                decision={currentApproval?.decision || 'pending'}
                onApprove={() => handleApprove(currentApproval?.id)}
                onReject={() => handleReject(currentApproval?.id)}
                onReplay={runDemo}
              />
            )}
        </div>

        {/* Message Composer */}
        <Composer onSendMessage={sendMessage} />
      </main>
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-bg text-ink flex items-center justify-center font-display">
          Loading Sada Chat…
        </div>
      }
    >
      <ChatContent />
    </Suspense>
  );
}
