'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { AgentStepProps } from './AgentStep';
import { ProposedTaskItem, ApprovalDecision } from '@/types/chat';
import { PendingApproval } from '@/lib/types';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  meta?: string;
  steps?: AgentStepProps[];
  citations?: Array<{ noteId: string; title: string }>;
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
}

export function useLiveAgentChat({
  conversationId,
  selectedNoteId,
  initialQuery,
  onTitleUpdate,
}: UseLiveAgentChatOptions = {}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isThinking, setIsThinking] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [currentSteps, setCurrentSteps] = useState<AgentStepProps[]>([]);
  const [currentCitations, setCurrentCitations] = useState<Array<{ noteId: string; title: string }>>([]);
  const [currentApproval, setCurrentApproval] = useState<{
    id: string;
    proposed: ProposedTaskItem[];
    decision: ApprovalDecision;
  } | null>(null);

  // Demo mode is explicitly OFF by default for real user chats
  const [isDemoMode, setIsDemoMode] = useState(false);
  const demoTimersRef = useRef<NodeJS.Timeout[]>([]);
  const [demoPhase, setDemoPhase] = useState(0);
  const [demoDecision, setDemoDecision] = useState<ApprovalDecision>('pending');

  // Load existing messages when conversationId changes
  useEffect(() => {
    if (!conversationId) {
      setMessages([]);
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
              data.messages.map((m: {
                id: string;
                role: 'user' | 'assistant';
                content: string;
                meta?: string;
                steps?: AgentStepProps[];
                citations?: Array<{ noteId: string; title: string }>;
                approval?: { id: string; proposed: ProposedTaskItem[]; decision: ApprovalDecision };
              }) => ({
                id: m.id,
                role: m.role,
                content: m.content,
                meta: m.meta || undefined,
                steps: m.steps || undefined,
                citations: m.citations || undefined,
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

  const clearDemoTimers = useCallback(() => {
    demoTimersRef.current.forEach((t) => clearTimeout(t));
    demoTimersRef.current = [];
  }, []);

  const runDemo = useCallback(() => {
    clearDemoTimers();
    setIsDemoMode(true);
    setDemoDecision('pending');
    setDemoPhase(0);
    const timings = [700, 1700, 2700, 3700, 4900, 5700];
    timings.forEach((ms, index) => {
      const id = setTimeout(() => {
        setDemoPhase(index + 1);
      }, ms);
      demoTimersRef.current.push(id);
    });
  }, [clearDemoTimers]);

  const startNewChat = useCallback(() => {
    clearDemoTimers();
    setIsDemoMode(false);
    setMessages([]);
    setStreamingText('');
    setCurrentSteps([]);
    setCurrentCitations([]);
    setCurrentApproval(null);
    setIsThinking(false);
    setIsTyping(false);
  }, [clearDemoTimers]);

  const sendMessage = useCallback(
    async (text: string) => {
      if (!text.trim()) return;

      setIsDemoMode(false);
      clearDemoTimers();

      const userMsg: ChatMessage = {
        id: `user_${Date.now()}`,
        role: 'user',
        content: text,
        meta: `Message · ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
      };

      setMessages((prev) => [...prev, userMsg]);
      setIsThinking(true);
      setIsTyping(false);
      setStreamingText('');
      setCurrentSteps([]);
      setCurrentCitations([]);
      setCurrentApproval(null);

      // Persist user message to Supabase
      if (conversationId) {
        fetch(`/api/conversations/${conversationId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messageId: userMsg.id,
            role: 'user',
            content: text,
            meta: userMsg.meta,
          }),
        }).catch(console.warn);

        if (onTitleUpdate && messages.length === 0) {
          onTitleUpdate(text.slice(0, 40));
        }
      }

      try {
        const history = [...messages, userMsg].map((m) => ({
          role: m.role,
          content: m.content,
        }));

        const res = await fetch('/api/agent/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: history,
            selectedNoteId,
            stream: true,
          }),
        });

        if (!res.ok) {
          throw new Error(`Chat error ${res.status}`);
        }

        if (!res.body) {
          throw new Error('No response stream available');
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let accumulatedText = '';
        const stepMap = new Map<string, AgentStepProps>();
        let capturedApproval: PendingApproval | null = null;
        let finalCitations: Array<{ noteId: string; title: string }> = [];

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            const dataStr = line.slice(6).trim();
            if (!dataStr) continue;

            try {
              const event = JSON.parse(dataStr);

              if (event.type === 'step') {
                setIsThinking(false);
                setIsTyping(true);
                const stepKey = event.step.callId;
                const existing = stepMap.get(stepKey);
                stepMap.set(stepKey, {
                  ...existing,
                  label: event.step.label || existing?.label || 'Processing',
                  detail: event.step.detail || existing?.detail || '',
                  state: event.step.state || 'running',
                  at: event.step.stepIndex ?? existing?.at ?? 1,
                });
                setCurrentSteps(Array.from(stepMap.values()));
              } else if (event.type === 'text-delta') {
                setIsThinking(false);
                setIsTyping(false);
                accumulatedText += event.text;
                setStreamingText(accumulatedText);
              } else if (event.type === 'approval') {
                capturedApproval = event.approval;
                setCurrentApproval({
                  id: capturedApproval?.id || `appr_${Date.now()}`,
                  proposed: ((capturedApproval?.details?.tasks as Array<{
                    title: string;
                    due_date?: string;
                    source_note_id?: string;
                  }>) || []).map((t, idx) => ({
                    title: t.title,
                    due: t.due_date ? `«${t.due_date}»` : 'Not specified',
                    src: t.source_note_id || 'Voice note',
                    delay: `${(0.1 * idx + 0.15).toFixed(2)}s`,
                  })),
                  decision: 'pending',
                });
              } else if (event.type === 'citations') {
                finalCitations = event.citations || [];
                setCurrentCitations(finalCitations);
              }
            } catch {
              // Ignore non-json lines
            }
          }
        }

        setIsThinking(false);
        setIsTyping(false);

        const finalSteps = Array.from(stepMap.values());
        const assistantMsg: ChatMessage = {
          id: `asst_${Date.now()}`,
          role: 'assistant',
          content: accumulatedText,
          meta: `Sada · ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
          steps: finalSteps.length > 0 ? finalSteps : undefined,
          citations: finalCitations.length > 0 ? finalCitations : undefined,
          approval: capturedApproval
            ? {
                id: capturedApproval.id,
                decision: 'pending',
                proposed: ((capturedApproval.details?.tasks as Array<{
                  title: string;
                  due_date?: string;
                  source_note_id?: string;
                }>) || []).map((t, idx) => ({
                  title: t.title,
                  due: t.due_date ? `«${t.due_date}»` : 'Not specified',
                  src: t.source_note_id || 'Voice note',
                  delay: `${(0.1 * idx + 0.15).toFixed(2)}s`,
                })),
              }
            : undefined,
        };

        setMessages((prev) => [...prev, assistantMsg]);
        setStreamingText('');
        setCurrentSteps([]);
        setCurrentCitations([]);
        setCurrentApproval(null);

        // Persist assistant response to Supabase
        if (conversationId) {
          fetch(`/api/conversations/${conversationId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              messageId: assistantMsg.id,
              role: 'assistant',
              content: accumulatedText,
              meta: assistantMsg.meta,
              steps: assistantMsg.steps,
              citations: assistantMsg.citations,
              approval: assistantMsg.approval,
            }),
          }).catch(console.warn);
        }
      } catch (err: unknown) {
        console.error('Failed to send live agent chat message:', err);
        setIsThinking(false);
        setIsTyping(false);
      }
    },
    [messages, selectedNoteId, conversationId, onTitleUpdate, clearDemoTimers]
  );

  // Handle Approvals
  const handleApprove = useCallback(
    async (approvalId?: string) => {
      const targetId = approvalId || currentApproval?.id;
      if (!targetId) return;

      try {
        const res = await fetch('/api/agent/approve', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ approvalId: targetId, decision: 'approved' }),
        });
        if (res.ok) {
          setCurrentApproval((prev) => (prev ? { ...prev, decision: 'approved' } : null));
          setMessages((prev) =>
            prev.map((m) =>
              m.approval?.id === targetId
                ? { ...m, approval: { ...m.approval, decision: 'approved' } }
                : m
            )
          );
        }
      } catch (err) {
        console.error('Approval failed:', err);
      }
    },
    [currentApproval]
  );

  const handleReject = useCallback(
    async (approvalId?: string) => {
      const targetId = approvalId || currentApproval?.id;
      if (!targetId) return;

      try {
        const res = await fetch('/api/agent/approve', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ approvalId: targetId, decision: 'rejected' }),
        });
        if (res.ok) {
          setCurrentApproval((prev) => (prev ? { ...prev, decision: 'rejected' } : null));
          setMessages((prev) =>
            prev.map((m) =>
              m.approval?.id === targetId
                ? { ...m, approval: { ...m.approval, decision: 'rejected' } }
                : m
            )
          );
        }
      } catch (err) {
        console.error('Reject failed:', err);
      }
    },
    [currentApproval]
  );

  // Auto-run query if initialQuery passed from Dashboard or Note Detail
  useEffect(() => {
    if (initialQuery && initialQuery.trim()) {
      sendMessage(initialQuery.trim());
    }
  }, [initialQuery, sendMessage]);

  return {
    isDemoMode,
    demoPhase,
    demoDecision,
    demoSteps: [],
    demoProposed: [],
    runDemo,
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
  };
}
