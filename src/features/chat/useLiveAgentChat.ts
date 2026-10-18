'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { AgentStepProps } from './AgentStep';
import { ProposedTaskItem, ApprovalDecision, ConversationItem } from '@/types/chat';
import { PendingApproval } from '@/lib/types';
import { mockAgentSteps, mockProposedTasks } from '@/mocks/conversations';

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
  selectedNoteId?: string;
  initialQuery?: string;
}

export function useLiveAgentChat({ selectedNoteId, initialQuery }: UseLiveAgentChatOptions = {}) {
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

  // Fallback demo state if user wants demo simulation or replays
  const [isDemoMode, setIsDemoMode] = useState(!initialQuery);
  const demoTimersRef = useRef<NodeJS.Timeout[]>([]);
  const [demoPhase, setDemoPhase] = useState(6);
  const [demoDecision, setDemoDecision] = useState<ApprovalDecision>('pending');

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
          const lines = buffer.split('\n\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (trimmed.startsWith('data: ')) {
              try {
                const event = JSON.parse(trimmed.slice(6));

                if (event.type === 'step') {
                  setIsThinking(false);
                  stepMap.set(event.id || event.toolName, {
                    label: event.label,
                    detail: event.detail,
                    running: event.running,
                    done: event.done,
                    labelAnim: event.running ? 'animate-pulse-slow' : 'none',
                  });
                  setCurrentSteps(Array.from(stepMap.values()));
                } else if (event.type === 'text-delta') {
                  setIsThinking(false);
                  setIsTyping(false);
                  accumulatedText += event.delta;
                  setStreamingText(accumulatedText);
                } else if (event.type === 'finish') {
                  if (event.approvals && event.approvals.length > 0) {
                    const firstAppr = event.approvals[0] as PendingApproval;
                    capturedApproval = firstAppr;
                    const tasksList = (firstAppr.payload?.tasks as Array<{
                      title: string;
                      due_date?: string;
                      source_note_id?: string;
                    }>) || [];
                    setCurrentApproval({
                      id: firstAppr.id,
                      decision: 'pending',
                      proposed: tasksList.map((t, idx) => ({
                        title: t.title,
                        due: t.due_date ? `«${t.due_date}»` : 'Not specified',
                        src: t.source_note_id || 'Voice note',
                        delay: `${(0.1 * idx + 0.15).toFixed(2)}s`,
                      })),
                    });
                  }

                  if (event.citations) {
                    finalCitations = event.citations;
                    setCurrentCitations(finalCitations);
                  }
                }
              } catch (parseErr) {
                console.error('SSE parse error:', parseErr);
              }
            }
          }
        }

        setIsThinking(false);
        setIsTyping(false);

        // Commit assistant message to history
        const assistantMsg: ChatMessage = {
          id: `asst_${Date.now()}`,
          role: 'assistant',
          content: accumulatedText,
          steps: Array.from(stepMap.values()),
          citations: finalCitations,
          approval: capturedApproval
            ? {
                id: capturedApproval.id,
                decision: 'pending',
                proposed: ((capturedApproval.payload.tasks as Array<{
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
      } catch (err: unknown) {
        console.error('Failed to send live agent chat message:', err);
        setIsThinking(false);
        setIsTyping(false);
      }
    },
    [messages, selectedNoteId, clearDemoTimers]
  );

  // Handle Approvals
  const handleApprove = useCallback(
    async (approvalId?: string) => {
      if (isDemoMode) {
        setDemoDecision('approved');
        return;
      }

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
    [isDemoMode, currentApproval]
  );

  const handleReject = useCallback(
    async (approvalId?: string) => {
      if (isDemoMode) {
        setDemoDecision('rejected');
        return;
      }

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
    [isDemoMode, currentApproval]
  );

  // Auto-run query if initialQuery passed from Dashboard or Note Detail
  useEffect(() => {
    if (initialQuery && initialQuery.trim()) {
      sendMessage(initialQuery.trim());
    }
  }, [initialQuery, sendMessage]);

  // Demo step states matching sada.html
  const demoSteps = mockAgentSteps.map((s) => {
    const isRun = demoPhase === s.at;
    const isDone = demoPhase > s.at;
    return {
      label: isDone ? s.doneLabel : s.label,
      detail: s.detail,
      running: isRun,
      done: isDone,
      waiting: !isRun && !isDone,
      opacity: isRun || isDone ? '1' : '0.45',
      labelAnim: isRun ? 'animate-pulse-slow' : 'none',
    };
  });

  return {
    isDemoMode,
    demoPhase,
    demoDecision,
    demoSteps,
    demoProposed: mockProposedTasks,
    startNewChat: () => {
      clearDemoTimers();
      setIsDemoMode(false);
      setMessages([]);
      setStreamingText('');
      setCurrentSteps([]);
      setCurrentCitations([]);
      setCurrentApproval(null);
      setIsThinking(false);
      setIsTyping(false);
    },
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
  };
}
