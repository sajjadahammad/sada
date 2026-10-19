'use client';

import { create } from 'zustand';
import { mutate as mutateGlobal } from 'swr';
import type { AgentStepProps } from './AgentStep';
import type { ProposedTaskItem, ApprovalDecision } from '@/types/chat';
import type { PendingApproval } from '@/lib/types';

// Chat state is keyed by conversation id, the same model as `useChat({ id })` in the AI SDK and
// `thread_id` in LangGraph: every conversation owns its messages, status, stream and abort controller,
// so conversations run in parallel and keep running while you look at another one. Within a single
// conversation only one run is allowed at a time (the `status` guard that useChat uses).

export const MAX_PARALLEL_RUNS = 3;

// A chat with no server-side conversation yet lives under a draft key. Every new chat gets its own key,
// so starting another new chat while one is still being created can never overwrite it.
let draftCounter = 0;
const nextDraftKey = () => `draft_${++draftCounter}`;
export const isDraftKey = (key: string) => key.startsWith('draft_');

/** Same vocabulary as the AI SDK's useChat status. */
export type RunStatus = 'ready' | 'submitted' | 'streaming' | 'error';

type Citation = { noteId: string; title: string };

export interface LiveApproval {
  id: string;
  proposed: ProposedTaskItem[];
  decision: ApprovalDecision;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  meta?: string;
  steps?: AgentStepProps[];
  citations?: Citation[];
  /** Reasoning trace and the model that produced it; replayed unchanged on later turns (also across model switches). */
  reasoning?: string;
  model?: string;
  approval?: LiveApproval;
}

export interface ChatState {
  messages: ChatMessage[];
  /** Server history has been fetched (or the chat was created locally). */
  loaded: boolean;
  status: RunStatus;
  streamingText: string;
  steps: AgentStepProps[];
  citations: Citation[];
  approval: LiveApproval | null;
  error: string | null;
}

export const emptyChat: ChatState = {
  messages: [],
  loaded: false,
  status: 'ready',
  streamingText: '',
  steps: [],
  citations: [],
  approval: null,
  error: null,
};

export const isBusy = (c: ChatState) => c.status === 'submitted' || c.status === 'streaming';

interface ChatStore {
  chats: Record<string, ChatState>;
  /** The draft the "new chat" screen currently shows. */
  draftKey: string;
  patch: (key: string, p: Partial<ChatState> | ((s: ChatState) => Partial<ChatState>)) => void;
  /** Hand a draft chat over to its freshly created conversation id. */
  move: (from: string, to: string) => void;
  /** Open a fresh "new chat" screen. A draft that is running or has messages keeps its state. */
  newDraft: () => void;
  drop: (key: string) => void;
}

export const useChatStore = create<ChatStore>((set) => ({
  chats: {},
  draftKey: nextDraftKey(),
  patch: (key, p) =>
    set((s) => {
      const current = s.chats[key] ?? emptyChat;
      return { chats: { ...s.chats, [key]: { ...current, ...(typeof p === 'function' ? p(current) : p) } } };
    }),
  move: (from, to) =>
    set((s) => {
      const { [from]: moved, ...rest } = s.chats;
      return {
        chats: { ...rest, [to]: { ...(moved ?? emptyChat), loaded: true } },
        draftKey: s.draftKey === from ? nextDraftKey() : s.draftKey,
      };
    }),
  newDraft: () =>
    set((s) => {
      const current = s.chats[s.draftKey];
      const inUse = current && (current.messages.length > 0 || isBusy(current));
      const { [s.draftKey]: _unused, ...rest } = s.chats;
      return { draftKey: nextDraftKey(), chats: inUse ? s.chats : rest };
    }),
  drop: (key) =>
    set((s) => {
      const { [key]: _gone, ...rest } = s.chats;
      return { chats: rest };
    }),
}));

const controllers = new Map<string, AbortController>();

export function stopChat(key: string) {
  controllers.get(key)?.abort();
}

/** Abort and forget a conversation (after it is deleted). */
export function forgetChat(key: string) {
  stopChat(key);
  useChatStore.getState().drop(key);
}

const clock = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const toLiveApproval = (a: PendingApproval): LiveApproval => ({
  id: a.id,
  decision: 'pending',
  proposed:
    a.actionType === 'save_summary'
      ? [{ kind: 'summary', title: a.details.summary, due: '', src: a.details.noteTitle || a.details.noteId }]
      : (a.details?.tasks ?? []).map((t, idx) => ({
          title: t.title,
          due: t.due_date ? `«${t.due_date}»` : 'Not specified',
          src: t.source_note_id || 'Voice note',
          delay: `${(0.1 * idx + 0.15).toFixed(2)}s`,
        })),
});

export interface RunOptions {
  conversationId?: string;
  text: string;
  selectedNoteId?: string;
  /** Model captured at send time; switching the selector mid-run only affects the next message. */
  model: string;
  modelLabel: string;
  onConversationCreated?: (id: string, title: string) => void;
  onTitleUpdate?: (title: string) => void;
}

export async function runChat(opts: RunOptions) {
  const text = opts.text.trim();
  if (!text) return;

  const store = useChatStore.getState;
  const draftAtStart = store().draftKey;
  let key = opts.conversationId || draftAtStart;
  const chat = () => store().chats[key] ?? emptyChat;
  const patchFn = (p: Parameters<ChatStore['patch']>[1]) => store().patch(key, p);

  if (isBusy(chat())) return;
  if (Object.values(store().chats).filter(isBusy).length >= MAX_PARALLEL_RUNS) {
    patchFn({ error: `Up to ${MAX_PARALLEL_RUNS} chats can answer at once. Wait for one to finish, then try again.` });
    return;
  }

  const wasEmpty = chat().messages.length === 0;
  const userMsg: ChatMessage = {
    id: `user_${Date.now()}`,
    role: 'user',
    content: text,
    meta: `Message · ${clock()}`,
  };
  const history = [...chat().messages, userMsg].map((m) => ({
    role: m.role,
    content: m.content,
    ...(m.role === 'assistant' ? { reasoning_content: m.reasoning ?? '' } : {}),
  }));

  patchFn((s) => ({
    messages: [...s.messages, userMsg],
    status: 'submitted',
    streamingText: '',
    steps: [],
    citations: [],
    approval: null,
    error: null,
  }));

  const controller = new AbortController();
  let persistId: string | undefined = opts.conversationId || undefined;
  let stillOnThisChat = true; // false once the user opened another chat while this one was being created
  let accumulatedText = '';

  try {
    if (!persistId) {
      try {
        const res = await fetch('/api/conversations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: text.slice(0, 40) }),
        });
        const created = res.ok ? (await res.json())?.conversation?.id : null;
        if (typeof created === 'string') {
          stillOnThisChat = store().draftKey === draftAtStart;
          store().move(draftAtStart, created);
          key = created;
          persistId = created;
          mutateGlobal('/api/conversations');
          // Only steer the UI to the new conversation if the user is still looking at this chat.
          if (stillOnThisChat) opts.onConversationCreated?.(created, text.slice(0, 40));
        }
      } catch {
        // the chat still works without persistence
      }
    }
    controllers.set(key, controller);

    if (persistId) {
      fetch(`/api/conversations/${persistId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'user', content: text, meta: userMsg.meta }),
      }).catch(console.warn);
      if (wasEmpty && stillOnThisChat) opts.onTitleUpdate?.(text.slice(0, 40));
    }

    const res = await fetch('/api/agent/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: history,
        selectedNoteId: opts.selectedNoteId,
        conversationId: persistId,
        stream: true,
        model: opts.model,
      }),
      signal: controller.signal,
    });

    if (!res.ok || !res.body) {
      const body = await res.json().catch(() => null);
      throw new Error(body?.error || `Chat error ${res.status}`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let reasoning = '';
    let finished = false;
    let approval: LiveApproval | null = null;
    let citations: Citation[] = [];
    const stepMap = new Map<string, AgentStepProps>();

    const handleEvent = (event: Record<string, unknown>) => {
      switch (event.type) {
        case 'step': {
          const id = (event.id as string) || `step_${stepMap.size + 1}`;
          const existing = stepMap.get(id);
          const running = !!event.running;
          const done = !!event.done;
          stepMap.set(id, {
            label: (event.label as string) || existing?.label || 'Processing',
            detail: (event.detail as string) || existing?.detail || '',
            running,
            done,
            waiting: !running && !done,
            opacity: '1',
          });
          patchFn({ status: 'streaming', steps: Array.from(stepMap.values()) });
          break;
        }
        case 'text-delta':
          accumulatedText += (event.delta as string) || '';
          patchFn({ status: 'streaming', streamingText: accumulatedText });
          break;
        case 'approval':
          approval = toLiveApproval(event.approval as PendingApproval);
          patchFn({ approval });
          break;
        case 'citations':
          citations = (event.citations as Citation[]) || [];
          patchFn({ citations });
          break;
        case 'finish':
          finished = true;
          reasoning = (event.reasoning as string) || '';
          if (!accumulatedText) accumulatedText = (event.fullText as string) || '';
          break;
        case 'error':
          throw new Error((event.error as string) || 'The assistant ran into a problem.');
      }
    };

    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const data = line.slice(6).trim();
        if (!data) continue;
        let event: Record<string, unknown>;
        try {
          event = JSON.parse(data);
        } catch {
          continue; // partial or non-JSON line
        }
        handleEvent(event); // throws on an 'error' event
      }
    }

    // A stream that ends without `finish` was cut off; don't keep a half-finished turn.
    if (!finished) throw new Error('The connection dropped before the answer finished. Please try again.');
    if (!accumulatedText.trim() && !approval) {
      throw new Error('The assistant did not produce an answer. Please try again.');
    }

    const steps = Array.from(stepMap.values());
    const assistantMsg: ChatMessage = {
      id: `asst_${Date.now()}`,
      role: 'assistant',
      content: accumulatedText,
      meta: `Sada (${opts.modelLabel}) · ${clock()}`,
      steps: steps.length > 0 ? steps : undefined,
      citations: citations.length > 0 ? citations : undefined,
      reasoning: reasoning || undefined,
      model: opts.model,
      approval: approval ?? undefined,
    };

    patchFn((s) => ({
      messages: [...s.messages, assistantMsg],
      status: 'ready',
      streamingText: '',
      steps: [],
      citations: [],
      approval: null,
    }));
    persistAssistant(persistId, assistantMsg, accumulatedText || 'Task proposal');
  } catch (err: unknown) {
    if (controller.signal.aborted) {
      // The user pressed Stop: keep what was written so far, like useChat's stop().
      const partial = accumulatedText.trim();
      if (partial) {
        const stopped: ChatMessage = {
          id: `asst_${Date.now()}`,
          role: 'assistant',
          content: accumulatedText,
          meta: `Sada (${opts.modelLabel}) · ${clock()} · stopped`,
          model: opts.model,
        };
        patchFn((s) => ({ messages: [...s.messages, stopped] }));
        persistAssistant(persistId, stopped, accumulatedText);
      }
      patchFn({ status: 'ready', streamingText: '', steps: [], citations: [], approval: null });
    } else {
      console.error('Chat run failed:', err);
      patchFn({
        status: 'error',
        error: err instanceof Error ? err.message : 'Something went wrong. Please try again.',
        streamingText: '',
        steps: [],
        approval: null,
      });
    }
  } finally {
    controllers.delete(key);
  }
}

function persistAssistant(conversationId: string | undefined, m: ChatMessage, content: string) {
  if (!conversationId) return;
  fetch(`/api/conversations/${conversationId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      role: 'assistant',
      content,
      meta: m.meta,
      steps: m.steps,
      citations: m.citations,
      approval: m.approval,
      reasoning: m.reasoning,
      model: m.model,
    }),
  }).catch(console.warn);
}

/** Approve or reject a proposal, wherever it lives (any conversation, live or already saved). */
export async function resolveApproval(decision: 'approved' | 'rejected', approvalId: string) {
  const { chats, patch } = useChatStore.getState();
  const owner = Object.entries(chats).find(
    ([, c]) => c.approval?.id === approvalId || c.messages.some((m) => m.approval?.id === approvalId)
  )?.[0];

  try {
    const res = await fetch('/api/agent/approve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ approvalId, decision }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      throw new Error(body?.error || `Approval failed (${res.status})`);
    }

    for (const key of Object.keys(useChatStore.getState().chats)) {
      patch(key, (s) => ({
        approval: s.approval?.id === approvalId ? { ...s.approval, decision } : s.approval,
        messages: s.messages.map((m) => (m.approval?.id === approvalId ? { ...m, approval: { ...m.approval, decision } } : m)),
      }));
    }
    // An approval can create tasks or change a note's summary; refresh whichever lists are cached.
    if (decision === 'approved') {
      mutateGlobal((k) => typeof k === 'string' && (k === '/api/tasks' || k.startsWith('/api/notes')));
    }
  } catch (err) {
    console.error(`Approval ${decision} failed:`, err);
    if (owner) patch(owner, { error: err instanceof Error ? err.message : 'Could not save your decision. Please try again.' });
  }
}
