'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { mutate as mutateGlobal } from 'swr';
import { AgentStepProps } from './AgentStep';
import { ProposedTaskItem, ApprovalDecision } from '@/types/chat';
import { PendingApproval } from '@/lib/types';
import { useWorkspaceUIStore } from '@/lib/client-store';
import { IFM_MODELS } from '@/lib/models';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  meta?: string;
  steps?: AgentStepProps[];
  citations?: Array<{ noteId: string; title: string }>;
  /** Model reasoning trace; IFM requires it to be replayed with the assistant turn. */
  reasoning?: string;
  approval?: {
    id: string;
    proposed: ProposedTaskItem[];
    decision: ApprovalDecision;
  };
}

export interface UseLiveAgentChatOptions {
  conversationId?: string;
  selectedNoteId?: string;
  initialQuery?: string;
  onTitleUpdate?: (title: string) => void;
  onConversationCreated?: (id: string, title: string) => void;
}

type Citation = { noteId: string; title: string };
type LiveApproval = { id: string; proposed: ProposedTaskItem[]; decision: ApprovalDecision };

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

export function useLiveAgentChat({
  conversationId,
  selectedNoteId,
  initialQuery,
  onTitleUpdate,
  onConversationCreated,
}: UseLiveAgentChatOptions = {}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isThinking, setIsThinking] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [currentSteps, setCurrentSteps] = useState<AgentStepProps[]>([]);
  const [currentCitations, setCurrentCitations] = useState<Citation[]>([]);
  const [currentApproval, setCurrentApproval] = useState<LiveApproval | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedModel = useWorkspaceUIStore((s) => s.selectedModel);
  const activeModelOption = IFM_MODELS.find((m) => m.id === selectedModel);

  const messagesRef = useRef<ChatMessage[]>(messages);
  const justCreatedConvoIdRef = useRef<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const busyRef = useRef(false);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  // Load existing messages when conversationId changes
  useEffect(() => {
    if (!conversationId) {
      setMessages([]);
      return;
    }

    // Skip reload if this conversation was just initialized during an active message send
    if (justCreatedConvoIdRef.current === conversationId) {
      justCreatedConvoIdRef.current = null;
      return;
    }

    let isMounted = true;
    async function loadConversationMessages() {
      try {
        const res = await fetch(`/api/conversations/${conversationId}`);
        if (res.ok) {
          const data = await res.json();
          if (data?.messages && Array.isArray(data.messages) && isMounted) {
            setMessages(
              data.messages.map((m: ChatMessage) => ({
                id: m.id,
                role: m.role,
                content: m.content,
                meta: m.meta || undefined,
                steps: m.steps || undefined,
                citations: m.citations || undefined,
                reasoning: m.reasoning || undefined,
                approval: m.approval || undefined,
              }))
            );
          }
        }
      } catch (err) {
        console.warn('Could not load conversation messages:', err);
      }
    }

    loadConversationMessages();
    return () => {
      isMounted = false;
    };
  }, [conversationId]);

  const startNewChat = useCallback(() => {
    abortRef.current?.abort();
    setMessages([]);
    setStreamingText('');
    setCurrentSteps([]);
    setCurrentCitations([]);
    setCurrentApproval(null);
    setIsThinking(false);
    setIsTyping(false);
    setError(null);
  }, []);

  const sendMessage = useCallback(
    async (text: string, overrideConvoId?: string) => {
      if (!text.trim() || busyRef.current) return;
      busyRef.current = true;

      const isFirstMessage = messagesRef.current.length === 0;
      const userMsg: ChatMessage = {
        id: `user_${Date.now()}`,
        role: 'user',
        content: text,
        meta: `Message · ${clock()}`,
      };

      setMessages((prev) => [...prev, userMsg]);
      setIsThinking(true);
      setIsTyping(false);
      setStreamingText('');
      setCurrentSteps([]);
      setCurrentCitations([]);
      setCurrentApproval(null);
      setError(null);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        let effectiveConvoId = overrideConvoId || conversationId;
        if (!effectiveConvoId) {
          try {
            const cRes = await fetch('/api/conversations', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ title: text.trim().slice(0, 40) }),
            });
            if (cRes.ok) {
              const cData = await cRes.json();
              if (cData?.conversation?.id) {
                const newId: string = cData.conversation.id;
                effectiveConvoId = newId;
                justCreatedConvoIdRef.current = newId;
                onConversationCreated?.(newId, text.trim().slice(0, 40));
              }
            }
          } catch {
            // chat still works without persistence
          }
        }

        // Persist the user message
        if (effectiveConvoId) {
          fetch(`/api/conversations/${effectiveConvoId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ role: 'user', content: text, meta: userMsg.meta }),
          }).catch(console.warn);

          if (onTitleUpdate && isFirstMessage) onTitleUpdate(text.slice(0, 40));
        }

        const history = [...messagesRef.current, userMsg].map((m) => ({
          role: m.role,
          content: m.content,
          ...(m.role === 'assistant' ? { reasoning_content: m.reasoning ?? '' } : {}),
        }));

        const res = await fetch('/api/agent/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: history,
            selectedNoteId,
            conversationId: effectiveConvoId,
            stream: true,
            model: selectedModel,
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
        let accumulatedText = '';
        let reasoning = '';
        let finished = false;
        let capturedApproval: LiveApproval | null = null;
        let finalCitations: Citation[] = [];
        const stepMap = new Map<string, AgentStepProps>();

        const handleEvent = (event: Record<string, unknown>) => {
          switch (event.type) {
            case 'step': {
              setIsThinking(false);
              setIsTyping(true);
              const key = (event.id as string) || `step_${stepMap.size + 1}`;
              const existing = stepMap.get(key);
              const running = !!event.running;
              const done = !!event.done;
              stepMap.set(key, {
                label: (event.label as string) || existing?.label || 'Processing',
                detail: (event.detail as string) || existing?.detail || '',
                running,
                done,
                waiting: !running && !done,
                opacity: '1',
              });
              setCurrentSteps(Array.from(stepMap.values()));
              break;
            }
            case 'text-delta': {
              setIsThinking(false);
              setIsTyping(false);
              accumulatedText += (event.delta as string) || '';
              setStreamingText(accumulatedText);
              break;
            }
            case 'approval': {
              capturedApproval = toLiveApproval(event.approval as PendingApproval);
              setCurrentApproval(capturedApproval);
              break;
            }
            case 'citations': {
              finalCitations = (event.citations as Citation[]) || [];
              setCurrentCitations(finalCitations);
              break;
            }
            case 'finish': {
              finished = true;
              reasoning = (event.reasoning as string) || '';
              if (!accumulatedText) accumulatedText = (event.fullText as string) || '';
              break;
            }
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
            const dataStr = line.slice(6).trim();
            if (!dataStr) continue;

            let event: Record<string, unknown>;
            try {
              event = JSON.parse(dataStr);
            } catch {
              continue; // partial or non-JSON line
            }
            handleEvent(event); // may throw on an 'error' event
          }
        }

        // A stream that ends without `finish` was cut off; don't keep a half-finished turn.
        if (!finished) throw new Error('The connection dropped before the answer finished. Please try again.');
        if (!accumulatedText.trim() && !capturedApproval) {
          throw new Error('The assistant did not produce an answer. Please try again.');
        }

        const finalSteps = Array.from(stepMap.values());
        const assistantMsg: ChatMessage = {
          id: `asst_${Date.now()}`,
          role: 'assistant',
          content: accumulatedText,
          meta: `Sada (${activeModelOption?.shortName || 'K2 Horizon'}) · ${clock()}`,
          steps: finalSteps.length > 0 ? finalSteps : undefined,
          citations: finalCitations.length > 0 ? finalCitations : undefined,
          reasoning: reasoning || undefined,
          approval: capturedApproval ?? undefined,
        };

        setMessages((prev) => [...prev, assistantMsg]);
        setStreamingText('');
        setCurrentSteps([]);
        setCurrentCitations([]);
        setCurrentApproval(null);

        // Persist the assistant response
        if (effectiveConvoId) {
          fetch(`/api/conversations/${effectiveConvoId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              role: 'assistant',
              content: accumulatedText || 'Task proposal',
              meta: assistantMsg.meta,
              steps: assistantMsg.steps,
              citations: assistantMsg.citations,
              approval: assistantMsg.approval,
              reasoning: assistantMsg.reasoning,
            }),
          }).catch(console.warn);
        }
      } catch (err: unknown) {
        if (controller.signal.aborted) return;
        console.error('Failed to send live agent chat message:', err);
        setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
        setStreamingText('');
        setCurrentSteps([]);
        setCurrentApproval(null);
      } finally {
        busyRef.current = false;
        setIsThinking(false);
        setIsTyping(false);
      }
    },
    [selectedNoteId, conversationId, onTitleUpdate, onConversationCreated, selectedModel, activeModelOption]
  );

  const resolveApproval = useCallback(
    async (decision: 'approved' | 'rejected', approvalId?: string) => {
      const targetId = approvalId || currentApproval?.id;
      if (!targetId) return;

      try {
        const res = await fetch('/api/agent/approve', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ approvalId: targetId, decision }),
        });
        if (!res.ok) {
          const body = await res.json().catch(() => null);
          throw new Error(body?.error || `Approval failed (${res.status})`);
        }
        setCurrentApproval((prev) => (prev?.id === targetId ? { ...prev, decision } : prev));
        setMessages((prev) =>
          prev.map((m) => (m.approval?.id === targetId ? { ...m, approval: { ...m.approval, decision } } : m))
        );
        // An approval can create tasks or change a note's summary; refresh whichever lists are cached.
        if (decision === 'approved') {
          mutateGlobal((key) => typeof key === 'string' && (key === '/api/tasks' || key.startsWith('/api/notes')));
        }
      } catch (err) {
        console.error(`Approval ${decision} failed:`, err);
        setError(err instanceof Error ? err.message : 'Could not save your decision. Please try again.');
      }
    },
    [currentApproval]
  );

  const handleApprove = useCallback((approvalId?: string) => resolveApproval('approved', approvalId), [resolveApproval]);
  const handleReject = useCallback((approvalId?: string) => resolveApproval('rejected', approvalId), [resolveApproval]);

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
    messages,
    isThinking,
    isTyping,
    streamingText,
    currentSteps,
    currentCitations,
    currentApproval,
    error,
    clearError: () => setError(null),
    sendMessage,
    handleApprove,
    handleReject,
  };
}
