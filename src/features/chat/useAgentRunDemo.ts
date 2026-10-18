'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { mockAgentSteps, mockProposedTasks } from '@/mocks/conversations';
import { ApprovalDecision } from '@/types/chat';

export interface UseAgentRunDemoOptions {
  autoplay?: boolean;
}

export function useAgentRunDemo({ autoplay = true }: UseAgentRunDemoOptions = {}) {
  const [phase, setPhase] = useState<number>(autoplay ? 0 : 6);
  const [decision, setDecision] = useState<ApprovalDecision>('pending');
  const timersRef = useRef<NodeJS.Timeout[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
  }, []);

  const run = useCallback(() => {
    clearTimers();
    const timings = [700, 1700, 2700, 3700, 4900, 5700];
    timings.forEach((ms, index) => {
      const id = setTimeout(() => {
        setPhase(index + 1);
      }, ms);
      timersRef.current.push(id);
    });
  }, [clearTimers]);

  useEffect(() => {
    if (autoplay && phase === 0) {
      run();
    }
    return () => clearTimers();
  }, [autoplay, phase, run, clearTimers]);

  const approve = useCallback(() => {
    setDecision('approved');
  }, []);

  const reject = useCallback(() => {
    setDecision('rejected');
  }, []);

  const replay = useCallback(() => {
    setDecision('pending');
    setPhase(0);
    run();
  }, [run]);

  const steps = mockAgentSteps.map((s) => {
    const isRun = phase === s.at;
    const isDone = phase > s.at;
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
    phase,
    decision,
    isThinking: phase >= 1 && phase <= 4,
    isTyping: phase === 4,
    isAnswered: phase >= 5,
    showApproval: phase >= 6,
    steps,
    proposed: mockProposedTasks,
    approve,
    reject,
    replay,
  };
}
