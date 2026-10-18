'use client';

import React, { Suspense, useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { IconRail } from '@/components/layout/IconRail';
import { ConversationList } from '@/features/chat/ConversationList';
import { ChatHeader } from '@/features/chat/ChatHeader';
import { UserMessage } from '@/features/chat/UserMessage';
import { AssistantMessage } from '@/features/chat/AssistantMessage';
import { Composer } from '@/features/chat/Composer';
import { useLiveAgentChat } from '@/features/chat/useLiveAgentChat';
import { ConversationItem } from '@/types/chat';
import { Icon } from '@/components/icons/Icon';

function ChatContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const selectedNoteId = searchParams.get('noteId') || '';

  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [activeConvoId, setActiveConvoId] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);

  // Load real conversations from Supabase API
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
                  active: false,
                };
              }
            );

            setConversations(mapped);
            if (mapped.length > 0) {
              setActiveConvoId(mapped[0].id);
            }
          }
        }
      } catch (err) {
        console.warn('Failed to load conversations:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadConversations();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleTitleUpdate = (newTitle: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === activeConvoId ? { ...c, title: newTitle } : c))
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
    sendMessage,
    handleApprove,
    handleReject,
  } = useLiveAgentChat({
    conversationId: activeConvoId,
    selectedNoteId,
    initialQuery,
    onTitleUpdate: handleTitleUpdate,
  });

  const activeConvo = conversations.find((c) => c.id === activeConvoId);

  const handleNewChat = async () => {
    try {
      const res = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'New conversation' }),
      });
      const data = await res.json();
      if (data?.conversation?.id) {
        const newConvo: ConversationItem = {
          id: data.conversation.id,
          title: data.conversation.title || 'New conversation',
          meta: 'Just now',
          active: true,
          live: true,
        };
        setConversations((prev) => [newConvo, ...prev.map((c) => ({ ...c, active: false }))]);
        setActiveConvoId(newConvo.id);
        startNewChat();
      }
    } catch {
      const fallbackId = `convo_${Date.now()}`;
      const newConvo: ConversationItem = {
        id: fallbackId,
        title: 'New conversation',
        meta: 'Just now',
        active: true,
        live: true,
      };
      setConversations((prev) => [newConvo, ...prev]);
      setActiveConvoId(fallbackId);
      startNewChat();
    }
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

  const handleComposerSend = async (text: string) => {
    if (!activeConvoId) {
      try {
        const res = await fetch('/api/conversations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: text.slice(0, 40) }),
        });
        const data = await res.json();
        const cid = data?.conversation?.id || `convo_${Date.now()}`;
        const newConvo: ConversationItem = {
          id: cid,
          title: text.slice(0, 40),
          meta: 'Just now',
          active: true,
        };
        setConversations((prev) => [newConvo, ...prev]);
        setActiveConvoId(cid);
        sendMessage(text);
        return;
      } catch {
        // proceed
      }
    }
    sendMessage(text);
  };

  const starterChips = [
    { label: 'Summarize my recent voice notes', icon: 'notes' as const },
    { label: 'What tasks are waiting on me?', icon: 'check' as const },
    { label: 'ما هي أهم النقاط في ملاحظاتي الأخيرة؟', icon: 'chat' as const },
  ];

  return (
    <div
      data-sada="1"
      className="w-full min-h-screen bg-bg text-ink font-ui flex flex-col md:flex-row overflow-x-hidden"
    >
      {/* 84px Hero Icon Rail */}
      <IconRail currentRoute="chat" className="hidden md:flex" />

      {/* 280px Real Conversation List */}
      <ConversationList
        conversations={conversations}
        activeId={activeConvoId}
        onSelect={handleSelectConversation}
        onNewChat={handleNewChat}
        className="hidden lg:flex"
      />

      {/* Main Chat Flow Area */}
      <main className="flex-1 basis-140 min-w-0 flex flex-col min-h-screen">
        <ChatHeader
          title={activeConvo?.title || 'Chat with Sada'}
          onNewChat={handleNewChat}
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

        {/* Floating Chat Composer */}
        <div className="p-7 px-6 sm:px-9 pt-0">
          <div className="w-full max-w-215 mx-auto">
            <Composer onSend={handleComposerSend} isLoading={isThinking || isTyping} />
          </div>
        </div>
      </main>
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
