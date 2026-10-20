'use client';

import React, { Suspense, useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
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
import { forgetChat } from '@/features/chat/chat-store';
import { ConversationItem } from '@/types/chat';
import { Icon } from '@/components/icons/Icon';
import { useConversations } from '@/lib/swr';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

function ChatContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const selectedNoteId = searchParams.get('noteId') || '';

  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [activeConvoId, setActiveConvoId] = useState<string>('');
  const [convoToDelete, setConvoToDelete] = useState<{ id: string; title: string } | null>(null);
  const [isDeletingConvo, setIsDeletingConvo] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [showConvos, setShowConvos] = useState(false);

  const hasInitializedRef = useRef(false);

  // SWR cached conversations
  const { conversations: rawConvos, mutate: mutateConversations } = useConversations();

  useEffect(() => {
    if (rawConvos.length === 0) {
      setConversations((prev) => prev.length === 0 ? prev : []);
      return;
    }
    const mapped: ConversationItem[] = rawConvos.map(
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
          active: c.id === activeConvoId,
        };
      }
    );

    setConversations(mapped);

    // Only on initial cold load, optionally select the first conversation if no specific target
    if (!hasInitializedRef.current) {
      hasInitializedRef.current = true;
      if (!initialQuery && !selectedNoteId && !activeConvoId) {
        setActiveConvoId(mapped[0].id);
      }
    }
  }, [rawConvos, initialQuery, selectedNoteId, activeConvoId]);

  const handleTitleUpdate = (newTitle: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === activeConvoId ? { ...c, title: newTitle } : c))
    );
  };

  const handleConversationCreated = (id: string, title: string) => {
    setActiveConvoId(id);
    setConversations((prev) => [
      { id, title, meta: 'Just now', active: true, live: true },
      ...prev.map((c) => ({ ...c, active: c.id === id })),
    ]);
    mutateConversations();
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
    conversationId: activeConvoId,
    selectedNoteId,
    initialQuery,
    onTitleUpdate: handleTitleUpdate,
    onConversationCreated: handleConversationCreated,
  });

  // Conversations answering in the background get a live dot; switching away never stops them.
  const running = useRunningChats();
  const activeConvo = conversations.find((c) => c.id === activeConvoId);

  const handleNewChat = () => {
    setActiveConvoId('');
    startNewChat();
    setConversations((prev) =>
      prev.map((c) => ({
        ...c,
        active: false,
      }))
    );
  };

  const handleSelectConversation = (id: string) => {
    setActiveConvoId(id);
    setConversations((prev) =>
      prev.map((c) => ({
        ...c,
        active: c.id === id,
      }))
    );
  };

  const handleComposerSend = (text: string, pdf?: { name: string; text: string }) => {
    sendMessage(text, activeConvoId, pdf);
  };

  const starterChips = [
    { label: 'Summarize my recent voice notes', icon: 'notes' as const },
    { label: 'What tasks are waiting on me?', icon: 'check' as const },
    { label: 'ما هي أهم النقاط في ملاحظاتي الأخيرة؟', icon: 'chat' as const },
  ];

  const handleConfirmDeleteConvo = async () => {
    if (!convoToDelete) return;
    setIsDeletingConvo(true);
    setDeleteError(null);
    try {
      const res = await fetch(`/api/conversations/${convoToDelete.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Could not delete the conversation. Please try again.');
      forgetChat(convoToDelete.id);
      setConversations((prev) => prev.filter((c) => c.id !== convoToDelete.id));
      if (activeConvoId === convoToDelete.id) {
        handleNewChat();
      }
      await mutateConversations();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Could not delete the conversation. Please try again.');
    } finally {
      setIsDeletingConvo(false);
      setConvoToDelete(null);
    }
  };

  return (
    <div
      data-sada="1"
      className="w-full min-h-screen bg-bg text-ink font-ui flex flex-col md:flex-row overflow-x-hidden pb-18 md:pb-0"
    >
      {/* 84px Hero Icon Rail */}
      <IconRail currentRoute="chat" className="hidden md:flex" />

      {/* 280px Real Conversation List */}
      <ConversationList
        conversations={conversations.map((c) => ({ ...c, live: running.includes(c.id) }))}
        activeId={activeConvoId}
        onSelect={handleSelectConversation}
        onNewChat={handleNewChat}
        onDelete={(id, title) => setConvoToDelete({ id, title })}
        className="hidden lg:flex"
      />

      {/* Main Chat Flow Area */}
      <main className="flex-1 basis-140 min-w-0 flex flex-col min-h-screen md:h-screen md:max-h-screen md:overflow-hidden">
        <ChatHeader
          title={activeConvo?.title || 'Chat with Sada'}
          onNewChat={handleNewChat}
          onOpenConversations={() => setShowConvos(true)}
          onDeleteChat={
            activeConvoId
              ? () =>
                  setConvoToDelete({
                    id: activeConvoId,
                    title: activeConvo?.title || 'this conversation',
                  })
              : undefined
          }
        />

        {/* Message Stream */}
        <div className="flex-1 w-full max-w-215 mx-auto box-border p-7 px-6 sm:px-9 flex flex-col gap-5.5 overflow-y-auto">
          {/* Empty Conversation Zero State */}
          {messages.length === 0 && !streamingText && !isThinking && (
            <div className="py-16 flex flex-col items-center justify-center text-center gap-4 animate-fade-up">
              <div className="w-14 h-16 rounded-t-full rounded-b-xl bg-surface-2 text-accent flex items-center justify-center font-display text-2xl font-bold shadow-xs">
                ص
              </div>
              <div className="flex flex-col gap-1 max-w-md">
                <h3 className="m-0 font-display font-semibold text-title">
                  Ask about your notes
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
                    onClick={() => handleComposerSend(chip.label)}
                    className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface border border-line text-ink text-caption hover:bg-surface-2 transition-colors cursor-pointer"
                  >
                    <Icon name={chip.icon} size={15} className="text-accent" />
                    <span>{chip.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Render Completed Real Messages */}
          {messages.map((m) =>
            m.role === 'user' ? (
              <UserMessage key={m.id} content={m.content} meta={m.meta} />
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

          {/* Live In-flight Assistant Stream */}
          {(streamingText || isThinking || isTyping) && (
            <AssistantMessage
              content={streamingText}
              isThinking={isThinking}
              isTyping={isTyping}
              steps={currentSteps}
              citations={currentCitations}
              showApproval={!!currentApproval}
              proposed={currentApproval?.proposed}
              decision={currentApproval?.decision}
              onApprove={() => handleApprove()}
              onReject={() => handleReject()}
            />
          )}
        </div>

        <ChatError message={error} onDismiss={clearError} />
        <ChatError message={deleteError} onDismiss={() => setDeleteError(null)} />

        {/* Floating Chat Composer */}
        <div className="p-7 px-6 sm:px-9 pt-0">
          <div className="w-full max-w-215 mx-auto">
            <Composer attachmentKey={activeConvoId} onSend={handleComposerSend} isLoading={isBusy} disabled={isHistoryLoading} onStop={stop} />
          </div>
        </div>
      </main>

      <ConversationDrawer open={showConvos} onClose={() => setShowConvos(false)}>
        <ConversationList
          conversations={conversations.map((c) => ({ ...c, live: running.includes(c.id) }))}
          activeId={activeConvoId}
          onSelect={(id) => {
            handleSelectConversation(id);
            setShowConvos(false);
          }}
          onNewChat={() => {
            handleNewChat();
            setShowConvos(false);
          }}
          onDelete={(id, title) => {
            setShowConvos(false);
            setConvoToDelete({ id, title });
          }}
        />
      </ConversationDrawer>

      <MobileTabBar currentRoute="chat" />

      <ConfirmDialog
        isOpen={!!convoToDelete}
        title="Delete conversation?"
        description={`"${convoToDelete?.title || 'This conversation'}" and all its messages will be permanently deleted.`}
        confirmLabel="Delete chat"
        variant="danger"
        loading={isDeletingConvo}
        onConfirm={handleConfirmDeleteConvo}
        onCancel={() => setConvoToDelete(null)}
      />
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full min-h-screen bg-bg flex items-center justify-center text-muted font-ui">
          Loading conversation…
        </div>
      }
    >
      <ChatContent />
    </Suspense>
  );
}
