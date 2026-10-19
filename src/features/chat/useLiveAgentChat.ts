'use client';

import { useCallback, useEffect, useRef } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useWorkspaceUIStore } from '@/lib/client-store';
import { IFM_MODELS } from '@/lib/models';
import {
  ChatMessage,
  emptyChat,
  isBusy,
  isDraftKey,
  resolveApproval,
  runChat,
  stopChat,
  useChatStore,
} from './chat-store';

export type { ChatMessage } from './chat-store';

export interface UseLiveAgentChatOptions {
  conversationId?: string;
  selectedNoteId?: string;
  initialQuery?: string;
  onTitleUpdate?: (title: string) => void;
  onConversationCreated?: (id: string, title: string) => void;
}

/** Ids of the conversations that are answering right now (for the "live" dot in the list). */
export function useRunningChats(): string[] {
  return useChatStore(
    useShallow((s) =>
      Object.entries(s.chats)
        .filter(([key, c]) => !isDraftKey(key) && isBusy(c))
        .map(([key]) => key)
    )
  );
}

/**
 * View of one conversation. The state itself lives in chat-store, keyed by conversation id, so
 * switching conversations, starting a new chat or changing model never interrupts a run.
 */
export function useLiveAgentChat({
  conversationId,
  selectedNoteId,
  initialQuery,
  onTitleUpdate,
  onConversationCreated,
}: UseLiveAgentChatOptions = {}) {
  const draftKey = useChatStore((s) => s.draftKey);
  const key = conversationId || draftKey;
  const chat = useChatStore((s) => s.chats[key]) ?? emptyChat;

  const selectedModel = useWorkspaceUIStore((s) => s.selectedModel);
  const activeModelOption = IFM_MODELS.find((m) => m.id === selectedModel);

  // Load saved history the first time a conversation is opened; afterwards the cache is the source of truth.
  useEffect(() => {
    if (!conversationId || useChatStore.getState().chats[conversationId]?.loaded) return;

    let live = true;
    (async () => {
      try {
        const res = await fetch(`/api/conversations/${conversationId}`);
        if (!res.ok || !live) return;
        const data = await res.json();
        if (!Array.isArray(data?.messages)) return;

        const messages: ChatMessage[] = data.messages.map((m: ChatMessage) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          meta: m.meta || undefined,
          steps: m.steps || undefined,
          citations: m.citations || undefined,
          reasoning: m.reasoning || undefined,
          model: m.model || undefined,
          approval: m.approval || undefined,
        }));
        // If a run started while this loaded, its local messages are newer than the server copy.
        useChatStore.getState().patch(conversationId, (s) => (isBusy(s) ? { loaded: true } : { messages, loaded: true }));
      } catch (err) {
        console.warn('Could not load conversation messages:', err);
      }
    })();

    return () => {
      live = false;
    };
  }, [conversationId]);

  /** Open a fresh "new chat" screen. Runs in other conversations are left alone. */
  const startNewChat = useCallback(() => {
    useChatStore.getState().newDraft();
  }, []);

  const sendMessage = useCallback(
    (text: string, overrideConvoId?: string) =>
      runChat({
        conversationId: overrideConvoId || conversationId,
        text,
        selectedNoteId,
        model: selectedModel,
        modelLabel: activeModelOption?.shortName || 'K2 Horizon',
        onConversationCreated,
        onTitleUpdate,
      }),
    [conversationId, selectedNoteId, selectedModel, activeModelOption, onConversationCreated, onTitleUpdate]
  );

  const handleApprove = useCallback(
    (approvalId?: string) => {
      const id = approvalId || chat.approval?.id;
      return id ? resolveApproval('approved', id) : Promise.resolve();
    },
    [chat.approval]
  );
  const handleReject = useCallback(
    (approvalId?: string) => {
      const id = approvalId || chat.approval?.id;
      return id ? resolveApproval('rejected', id) : Promise.resolve();
    },
    [chat.approval]
  );

  // Auto-run query once if initialQuery passed from Dashboard or Note Detail
  const initialQueryTriggered = useRef(false);
  useEffect(() => {
    if (initialQuery && initialQuery.trim() && !initialQueryTriggered.current) {
      initialQueryTriggered.current = true;
      sendMessage(initialQuery.trim());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  return {
    startNewChat,
    messages: chat.messages,
    status: chat.status,
    /** A run is in flight for THIS conversation (other conversations don't count). */
    isBusy: isBusy(chat),
    isThinking: chat.status === 'submitted',
    isTyping: chat.status === 'streaming' && !chat.streamingText,
    streamingText: chat.streamingText,
    currentSteps: chat.steps,
    currentCitations: chat.citations,
    currentApproval: chat.approval,
    error: chat.error,
    clearError: () =>
      useChatStore.getState().patch(key, (s) => ({ error: null, status: s.status === 'error' ? 'ready' : s.status })),
    sendMessage,
    stop: () => stopChat(key),
    handleApprove,
    handleReject,
  };
}
