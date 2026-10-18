'use client';

import React from 'react';
import { AgentSteps } from './AgentSteps';
import { CitationChip } from './CitationChip';
import { ApprovalCard } from './ApprovalCard';
import { AgentStepProps } from './AgentStep';
import { ProposedTaskItem, ApprovalDecision } from '@/types/chat';

export interface AssistantMessageProps {
  content?: string;
  isThinking?: boolean;
  isTyping?: boolean;
  isAnswered?: boolean;
  showApproval?: boolean;
  steps?: AgentStepProps[];
  proposed?: ProposedTaskItem[];
  decision?: ApprovalDecision;
  citations?: Array<{ noteId: string; title: string }>;
  onApprove?: () => void;
  onReject?: () => void;
  onReplay?: () => void;
  className?: string;
}

export function AssistantMessage({
  content,
  isThinking = false,
  isTyping = false,
  isAnswered = true,
  showApproval = false,
  steps = [],
  proposed = [],
  decision = 'pending',
  citations = [],
  onApprove,
  onReject,
  onReplay,
  className = '',
}: AssistantMessageProps) {
  return (
    <div className={`flex gap-3.5 items-start ${className}`}>
      {/* Arch Avatar with optional thinking ripple */}
      <div className="relative shrink-0 w-9 h-10.5" aria-hidden="true">
        {isThinking && (
          <span className="absolute inset-0 rounded-t-full rounded-b-xl border-2 border-accent animate-ring pointer-events-none" />
        )}
        <div className="relative w-9 h-10.5 rounded-t-full rounded-b-xl bg-surface-2 text-accent-text flex items-center justify-center font-display text-caption font-semibold select-none">
          ص
        </div>
      </div>

      {/* Main Response Content */}
      <div className="flex-1 min-w-0 flex flex-col gap-3 text-body leading-loose">
        {/* Step-by-step progress */}
        {steps.length > 0 && <AgentSteps steps={steps} />}

        {/* Typing dots */}
        {isTyping && (
          <div
            aria-label="Sada is writing"
            className="self-start flex gap-1.25 p-3 px-4 rounded-2xl bg-surface border border-line"
          >
            <span className="w-1.75 h-1.75 rounded-full bg-muted animate-dot" />
            <span
              className="w-1.75 h-1.75 rounded-full bg-muted animate-dot"
              style={{ animationDelay: '0.15s' }}
            />
            <span
              className="w-1.75 h-1.75 rounded-full bg-muted animate-dot"
              style={{ animationDelay: '0.3s' }}
            />
          </div>
        )}

        {/* Live streaming or completed response text */}
        {content ? (
          <div className="flex flex-col gap-2.5 animate-fade-up">
            <div className="whitespace-pre-wrap text-body leading-relaxed text-ink">
              {content}
            </div>
            {citations.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-micro text-muted font-medium">Sources:</span>
                {citations.map((c, i) => (
                  <CitationChip
                    key={c.noteId || i}
                    label={`${i + 1} · ${c.title || c.noteId}`}
                    href={`/notes/${c.noteId}`}
                  />
                ))}
              </div>
            )}
          </div>
        ) : isAnswered ? (
          /* Formulated Answer from sada.html demo */
          <div className="flex flex-col gap-3">
            <p className="m-0 animate-fade-up">
              Al Noor sent two voice notes this week. Between them they asked for five things. Two already exist as tasks, so I’ve left those alone.
            </p>

            <p
              className="m-0 animate-fade-up"
              style={{ animationDelay: '0.25s' }}
            >
              The three that are new: rework the hero section and send it before Thursday
              <CitationChip label="1 · Landing page 0:41" />
              , make the logo clearer on dark backgrounds
              <CitationChip label="2 · Landing page 1:12" />
              , and move pricing to three tiers
              <CitationChip label="3 · Landing page 1:48" />.
            </p>

            <p
              className="m-0 animate-fade-up"
              style={{ animationDelay: '0.5s' }}
            >
              The client said <span lang="ar" dir="rtl" className="font-semibold">«قبل يوم الخميس»</span> for the deadline. I kept their words instead of guessing a date.
            </p>
          </div>
        ) : null}

        {/* Interactive Human-in-the-loop Approval Card */}
        {showApproval && proposed.length > 0 && onApprove && onReject && (
          <ApprovalCard
            proposed={proposed}
            decision={decision}
            onApprove={onApprove}
            onReject={onReject}
            onReplay={onReplay}
          />
        )}
      </div>
    </div>
  );
}
