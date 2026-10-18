'use client';

import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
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

        {/* Live streaming or completed response text rendered as rich markdown */}
        {content ? (
          <div className="flex flex-col gap-2.5 animate-fade-up">
            <div className="text-body leading-relaxed text-ink flex flex-col gap-2.5">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  p: ({ children }) => <p className="m-0 leading-relaxed">{children}</p>,
                  strong: ({ children }) => (
                    <strong className="font-semibold text-ink">{children}</strong>
                  ),
                  ul: ({ children }) => (
                    <ul className="m-0 ps-5 list-disc flex flex-col gap-1.5">{children}</ul>
                  ),
                  ol: ({ children }) => (
                    <ol className="m-0 ps-5 list-decimal flex flex-col gap-1.5">{children}</ol>
                  ),
                  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
                  code: ({ children }) => (
                    <code className="px-1.5 py-0.5 rounded-md bg-surface-2 font-mono text-micro text-ink">
                      {children}
                    </code>
                  ),
                  blockquote: ({ children }) => (
                    <blockquote className="border-s-2 border-accent ps-3 my-1 text-muted italic">
                      {children}
                    </blockquote>
                  ),
                }}
              >
                {content}
              </ReactMarkdown>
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
