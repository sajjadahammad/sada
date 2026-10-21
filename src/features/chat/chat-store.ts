'use client';

import { Chat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';
import { create } from 'zustand';
import { mutate as mutateGlobal } from 'swr';
import { toChatMessage, type AgentUIMessage } from './chat-message';

export type { ChatMessage } from './chat-message';
export type { LiveApproval } from '@/lib/chat-shapes';
export const MAX_PARALLEL_RUNS = 3;
let draftCounter = 0;
const nextDraftKey = () => `draft_${++draftCounter}`;
export const isDraftKey = (key: string) => key.startsWith('draft_');

// The SDK owns messages and streams; the store tracks workspace state around each Chat.
export interface ChatState {
  loaded: boolean;
  running: boolean;
  error: string | null;
  decisions: Record<string, 'approved' | 'rejected'>;
}
export const emptyChat: ChatState = { loaded: false, running: false, error: null, decisions: {} };
export const isBusy = (chat: ChatState) => chat.running;
interface ChatStore {
  chats: Record<string, ChatState>;
  draftKey: string;
  patch: (key: string, patch: Partial<ChatState>) => void;
  move: (from: string, to: string) => void;
  newDraft: () => void;
  drop: (key: string) => void;
}
export const useChatStore = create<ChatStore>((set) => ({
  chats: {}, draftKey: nextDraftKey(),
  patch: (key, patch) => set((s) => ({ chats: { ...s.chats, [key]: { ...(s.chats[key] ?? emptyChat), ...patch } } })),
  move: (from, to) => set((s) => {
    const { [from]: moved, ...rest } = s.chats;
    const entry = instances.get(from);
    if (entry) {
      instances.delete(from);
      entry.key = to;
      instances.set(to, entry);
    }
    return { chats: { ...rest, [to]: { ...(moved ?? emptyChat), loaded: true } }, draftKey: s.draftKey === from ? nextDraftKey() : s.draftKey };
  }),
  newDraft: () => set(() => ({ draftKey: nextDraftKey() })),
  drop: (key) => set((s) => {
    const { [key]: _gone, ...rest } = s.chats;
    return { chats: rest };
  }),
}));
const instances = new Map<string, { key: string; chat: Chat<AgentUIMessage> }>();
const creating = new Map<string, AbortController>();

export function getChat(key: string): Chat<AgentUIMessage> {
  const existing = instances.get(key);
  if (existing) return existing.chat;
  const entry = { key, chat: null as unknown as Chat<AgentUIMessage> };
  const reportError = (error: string) => {
    if (instances.get(entry.key) === entry) useChatStore.getState().patch(entry.key, { error });
  };
  entry.chat = new Chat<AgentUIMessage>({
    id: key,
    transport: new DefaultChatTransport<AgentUIMessage>({
      api: '/api/agent/chat',
      fetch: (input, init) => {
        const signal = creating.get(entry.key)?.signal;
        return fetch(input, { ...init, signal: signal && init?.signal ? AbortSignal.any([signal, init.signal]) : signal ?? init?.signal });
      },
      prepareSendMessagesRequest: ({ messages, body }) => ({ body: {
        ...body,
        messages: messages.map((message) => {
          const m = toChatMessage(message);
          return { role: m.role, content: m.content, ...(m.role === 'assistant' ? { reasoning_content: m.reasoning ?? '' } : {}) };
        }),
      } }),
    }),
    onError: (error) => reportError(error.message),
    onFinish: ({ message, isAbort, isError }) => {
      if (isAbort || isError) return;
      const answer = toChatMessage(message);
      if (message.metadata?.saved === undefined) reportError('The connection dropped before the answer finished. Please try again.');
      else if (message.metadata.saved === false) reportError('The answer is shown here but could not be saved to your history.');
      else if (!answer.content.trim() && !answer.approval) reportError('The assistant did not produce an answer. Please try again.');
    },
  });
  instances.set(key, entry);
  return entry.chat;
}
export function stopChat(key: string) {
  creating.get(key)?.abort();
  void instances.get(key)?.chat.stop();
}
export function forgetChat(key: string) {
  const chat = instances.get(key)?.chat;
  instances.delete(key);
  creating.get(key)?.abort();
  void chat?.stop();
  useChatStore.getState().drop(key);
}
export interface RunOptions {
  conversationId?: string;
  text: string;
  selectedNoteId?: string;
  model: string;
  modelLabel: string;
  pdf?: { name: string; text: string };
  onConversationCreated?: (id: string, title: string) => void;
  onTitleUpdate?: (title: string) => void;
}
export async function runChat(opts: RunOptions) {
  const text = opts.text.trim();
  if (!text) return;
  const store = useChatStore.getState;
  const draft = store().draftKey;
  let key = opts.conversationId || draft;
  if (store().chats[key]?.running) return;
  if (Object.values(store().chats).filter(isBusy).length >= MAX_PARALLEL_RUNS) {
    store().patch(key, { error: `Up to ${MAX_PARALLEL_RUNS} chats can answer at once. Wait for one to finish, then try again.` });
    return;
  }
  const sdk = getChat(key);
  const wasEmpty = sdk.messages.length === 0;
  const meta = `Message · ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}${opts.pdf ? ` · PDF: ${opts.pdf.name}` : ''}`;
  sdk.messages = [...sdk.messages, { id: sdk.generateId(), role: 'user', metadata: { meta }, parts: [{ type: 'text', text }] }];
  store().patch(key, { running: true, error: null });
  const controller = new AbortController();
  creating.set(key, controller);
  let persistId = opts.conversationId;
  try {
    if (!persistId) {
      try {
        const res = await fetch('/api/conversations', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: text.slice(0, 40) }), signal: controller.signal,
        });
        const id = res.ok ? (await res.json())?.conversation?.id : null;
        controller.signal.throwIfAborted();
        if (typeof id === 'string') {
          const stillOnDraft = store().draftKey === draft;
          store().move(key, id);
          creating.delete(key);
          key = persistId = id;
          creating.set(key, controller);
          void mutateGlobal('/api/conversations');
          if (stillOnDraft) opts.onConversationCreated?.(id, text.slice(0, 40));
        }
      } catch (error) {
        if (controller.signal.aborted) throw error;
        // Continue without persistence if creating the conversation failed.
      }
    }
    controller.signal.throwIfAborted();
    if (wasEmpty) opts.onTitleUpdate?.(text.slice(0, 40));
    await sdk.sendMessage(undefined, {
      body: { timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone, selectedNoteId: opts.selectedNoteId, conversationId: persistId, model: opts.model, userMeta: meta, documentName: opts.pdf?.name, documentText: opts.pdf?.text },
    });
  } catch (error) {
    if (!controller.signal.aborted && instances.get(key)?.chat === sdk) store().patch(key, { error: error instanceof Error ? error.message : 'Something went wrong. Please try again.' });
  } finally {
    creating.delete(key);
    if (instances.get(key)?.chat === sdk) store().patch(key, { running: false });
  }
}
export async function resolveApproval(decision: 'approved' | 'rejected', approvalId: string) {
  const owner = [...instances].find(([, { chat }]) => chat.messages.some((m) => toChatMessage(m).approval?.id === approvalId))?.[0];
  if (!owner) return;
  try {
    const res = await fetch('/api/agent/approve', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ approvalId, decision }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      throw new Error(body?.error || `Approval failed (${res.status})`);
    }
    const state = useChatStore.getState();
    if (state.chats[owner]) state.patch(owner, { decisions: { ...state.chats[owner].decisions, [approvalId]: decision } });
    if (decision === 'approved') void mutateGlobal((k) => typeof k === 'string' && (k === '/api/tasks' || k.startsWith('/api/notes')));
  } catch (error) {
    if (useChatStore.getState().chats[owner]) useChatStore.getState().patch(owner, { error: error instanceof Error ? error.message : 'Could not save your decision. Please try again.' });
  }
}
