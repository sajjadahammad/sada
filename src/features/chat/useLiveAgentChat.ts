'use client';

import { useCallback, useEffect, useRef } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useChat } from '@ai-sdk/react';
import { toChatMessage, toUIMessage } from './chat-message';
import { useWorkspaceUIStore } from '@/lib/client-store';
import { IFM_MODELS } from '@/lib/models';
import {
  ChatMessage,
  emptyChat,
  getChat,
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
 * View of one persistent SDK Chat, keyed by conversation id, so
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
  const sdkChat = getChat(key);
  const sdk = useChat({ chat: sdkChat });
  const projected = sdk.messages.map((m) => toChatMessage(m, chat.decisions));
  const last = projected.at(-1);
  const liveMessage = chat.running && sdk.status === 'streaming' && last?.role === 'assistant' ? last : undefined;

  const selectedModel = useWorkspaceUIStore((s) => s.selectedModel);
  const activeModelOption = IFM_MODELS.find((m) => m.id === selectedModel);

  // Load saved history the first time a conversation is opened; afterwards the cache is the source of truth.
  useEffect(() => {
    if (!conversationId || useChatStore.getState().chats[conversationId]?.loaded) return;

    let live = true;
    (async () => {
      try {
        const res = await fetch(`/api/conversations/${conversationId}`);
        if (!res.ok) throw new Error('Could not load conversation history. Reload the page to try again.');
        const data = await res.json();
        if (!live) return;
        if (!Array.isArray(data?.messages)) throw new Error('Invalid conversation history. Reload the page to try again.');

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
        const target = getChat(conversationId);
        if (!target.messages.length && !useChatStore.getState().chats[conversationId]?.running) target.messages = messages.map(toUIMessage);
        useChatStore.getState().patch(conversationId, { loaded: true });
      } catch (err) {
        if (live) useChatStore.getState().patch(conversationId, { error: err instanceof Error ? err.message : 'Could not load conversation history.' });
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
    (text: string, overrideConvoId?: string, pdf?: { name: string; text: string }) => {
      const target = overrideConvoId || conversationId;
      if (target && !useChatStore.getState().chats[target]?.loaded) {
        useChatStore.getState().patch(target, { error: 'Conversation history is not loaded yet. Please wait or reload the page.' });
        return Promise.resolve();
      }
      return runChat({
        conversationId: overrideConvoId || conversationId,
        text,
        selectedNoteId,
        model: selectedModel,
        modelLabel: activeModelOption?.shortName || 'K2 Horizon',
        pdf,
        onConversationCreated,
        onTitleUpdate,
      });
    },
    [conversationId, selectedNoteId, selectedModel, activeModelOption, onConversationCreated, onTitleUpdate]
  );

  const handleApprove = useCallback(
    (approvalId?: string) => {
      const id = approvalId || liveMessage?.approval?.id;
      return id ? resolveApproval('approved', id) : Promise.resolve();
    },
    [liveMessage?.approval]
  );
  const handleReject = useCallback(
    (approvalId?: string) => {
      const id = approvalId || liveMessage?.approval?.id;
      return id ? resolveApproval('rejected', id) : Promise.resolve();
    },
    [liveMessage?.approval]
  );

  // Auto-run query once if initialQuery passed from Dashboard or Note Detail
  const initialQueryTriggered = useRef(false);
  useEffect(() => {
    if (initialQuery && initialQuery.trim() && (!conversationId || chat.loaded) && !initialQueryTriggered.current) {
      initialQueryTriggered.current = true;
      sendMessage(initialQuery.trim());
    }
  }, [initialQuery, conversationId, chat.loaded, sendMessage]);

  return {
    startNewChat,
    messages: liveMessage ? projected.slice(0, -1) : projected,
    status: sdk.status,
    /** A run is in flight for THIS conversation (other conversations don't count). */
    isBusy: isBusy(chat),
    isHistoryLoading: !!conversationId && !chat.loaded,
    isThinking: chat.running && sdk.status !== 'streaming',
    isTyping: sdk.status === 'streaming' && !liveMessage?.content,
    streamingText: liveMessage?.content || '',
    currentSteps: liveMessage?.steps ?? [],
    currentCitations: liveMessage?.citations ?? [],
    currentApproval: liveMessage?.approval,
    error: chat.error,
    clearError: () => {
      sdk.clearError();
      useChatStore.getState().patch(key, { error: null });
    },
    sendMessage,
    stop: () => stopChat(key),
    handleApprove,
    handleReject,
  };
}
