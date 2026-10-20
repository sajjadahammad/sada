'use client';

import React, { Suspense, useState, useEffect } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { IconRail } from '@/components/layout/IconRail';
import { ConversationList } from '@/features/chat/ConversationList';
import { ChatHeader } from '@/features/chat/ChatHeader';
import { UserMessage } from '@/features/chat/UserMessage';
import { AssistantMessage } from '@/features/chat/AssistantMessage';
import { Composer } from '@/features/chat/Composer';
import { ChatError } from '@/features/chat/ChatError';
import { ConversationDrawer } from '@/features/chat/ConversationDrawer';
import { MobileTabBar } from '@/components/layout/MobileTabBar';
import { useLiveAgentChat, useRunningChats } from '@/features/chat/useLiveAgentChat';
import { ConversationItem } from '@/types/chat';
import { Icon } from '@/components/icons/Icon';

function ConversationDetailContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const conversationId = (params?.conversationId as string) || '';
  const initialQuery = searchParams.get('q') || '';
  const selectedNoteId = searchParams.get('noteId') || '';

  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [showConvos, setShowConvos] = useState(false);

  // Fetch real conversations from Supabase API
  useEffect(() => {
    let isMounted = true;
    async function loadConversations() {
      try {
        const res = await fetch('/api/conversations');
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.conversations) && isMounted) {
            const mapped: ConversationItem[] = data.conversations.map(
              (c: { id: string; title: string; updated_at?: string }) => {
                let meta = 'Recent';
                if (c.updated_at) {
                  const d = new Date(c.updated_at);
                  meta = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                }
                return {
                  id: c.id,
                  title: c.title,
                  meta,
                  active: c.id === conversationId,
                };
              }
            );
            setConversations(mapped);
          }
        }
      } catch (err) {
        console.warn('Failed to load conversations:', err);
      }
    }

    loadConversations();
    return () => {
      isMounted = false;
    };
  }, [conversationId]);

  const handleTitleUpdate = (newTitle: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === conversationId ? { ...c, title: newTitle } : c))
    );
  };

  const {
    startNewChat,
    messages,
    isThinking,
    isTyping,
    streamingText,
    currentSteps,
    currentCitations,
    currentApproval,
    error,
    clearError,
    isBusy,
    isHistoryLoading,
    stop,
    sendMessage,
    handleApprove,
    handleReject,
  } = useLiveAgentChat({
    conversationId,
    selectedNoteId,
    initialQuery,
    onTitleUpdate: handleTitleUpdate,
  });

  const running = useRunningChats();
  const currentConvo = conversations.find((c) => c.id === conversationId);

  const handleNewChat = async () => {
    try {
      const res = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'New conversation' }),
      });
      const data = await res.json();
      if (data?.conversation?.id) {
        router.push(`/chat/${data.conversation.id}`);
        startNewChat();
        return;
      }
    } catch {
      // Fallback
    }
    router.push('/chat');
    startNewChat();
  };

  const handleSelectConversation = (id: string) => {
    router.push(`/chat/${id}`);
  };

  const starterChips = [
    { label: 'Summarize my recent voice notes', icon: 'notes' as const },
    { label: 'What tasks are waiting on me?', icon: 'check' as const },
    { label: 'ما هي أهم النقاط في ملاحظاتي الأخيرة؟', icon: 'chat' as const },
  ];

  return (
    <div
      data-sada="1"
      className="w-full min-h-screen bg-bg text-ink font-ui flex flex-col md:flex-row overflow-x-hidden pb-18 md:pb-0"
    >
      <IconRail currentRoute="chat" className="hidden md:flex" />

      <ConversationList
        conversations={conversations.map((c) => ({ ...c, live: running.includes(c.id) }))}
        activeId={conversationId}
        onSelect={handleSelectConversation}
        onNewChat={handleNewChat}
        className="hidden lg:flex"
      />

      <main className="flex-1 basis-140 min-w-0 flex flex-col min-h-screen md:h-screen md:max-h-screen md:overflow-hidden">
        <ChatHeader
          title={currentConvo?.title || 'Chat with Sada'}
          onNewChat={handleNewChat}
          onOpenConversations={() => setShowConvos(true)}
        />

        <div className="flex-1 w-full max-w-215 mx-auto box-border p-7 px-6 sm:px-9 flex flex-col gap-5.5 overflow-y-auto">
          {/* Empty state when no messages yet */}
          {messages.length === 0 && !streamingText && !isThinking && (
            <div className="py-16 flex flex-col items-center justify-center text-center gap-4 animate-fade-up">
              <div className="w-14 h-16 rounded-t-full rounded-b-xl bg-surface-2 text-accent flex items-center justify-center font-display text-2xl font-bold shadow-xs">
                ص
              </div>
              <div className="flex flex-col gap-1 max-w-md">
                <h3 className="m-0 font-display font-semibold text-title">
                  {currentConvo?.title || 'Ask about your notes'}
                </h3>
                <p className="m-0 text-caption text-muted">
                  Ask questions, search transcripts, or extract actionable tasks from your recorded voice notes.
                </p>
              </div>

              {/* Quick Starter Chips */}
              <div className="flex flex-wrap gap-2 justify-center max-w-lg pt-2">
                {starterChips.map((chip, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={isHistoryLoading}
                    onClick={() => sendMessage(chip.label, conversationId)}
                    className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface border border-line text-ink text-caption hover:bg-surface-2 transition-colors cursor-pointer"
                  >
                    <Icon name={chip.icon} size={15} className="text-accent" />
                    <span>{chip.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Render real conversation messages */}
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
              />
            )
          )}

          {/* Real live streaming assistant message */}
          {(streamingText || isThinking || isTyping || currentSteps.length > 0) && (
            <AssistantMessage
              content={streamingText}
              isThinking={isThinking}
              isTyping={isTyping}
              steps={currentSteps}
              citations={currentCitations}
              showApproval={!!currentApproval}
              proposed={currentApproval?.proposed}
              decision={currentApproval?.decision}
              onApprove={() => handleApprove(currentApproval?.id)}
              onReject={() => handleReject(currentApproval?.id)}
            />
          )}
        </div>

        <ChatError message={error} onDismiss={clearError} />

        <div className="p-7 px-6 sm:px-9 pt-0">
          <div className="w-full max-w-215 mx-auto">
            <Composer
              attachmentKey={conversationId}
              onSend={(text, pdf) => sendMessage(text, conversationId, pdf)}
              onSendMessage={(text, pdf) => sendMessage(text, conversationId, pdf)}
              isLoading={isBusy}
              disabled={isHistoryLoading}
              onStop={stop}
            />
          </div>
        </div>
      </main>

      <ConversationDrawer open={showConvos} onClose={() => setShowConvos(false)}>
        <ConversationList
          conversations={conversations.map((c) => ({ ...c, live: running.includes(c.id) }))}
          activeId={conversationId}
          onSelect={(id) => {
            handleSelectConversation(id);
            setShowConvos(false);
          }}
          onNewChat={() => {
            handleNewChat();
            setShowConvos(false);
          }}
        />
      </ConversationDrawer>

      <MobileTabBar currentRoute="chat" />
    </div>
  );
}

export default function ConversationDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-bg text-ink flex items-center justify-center font-display">
          Loading conversation…
        </div>
      }
    >
      <ConversationDetailContent />
    </Suspense>
  );
}
