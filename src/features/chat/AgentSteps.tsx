'use client';

import React, { useState } from 'react';
import { AgentStep, AgentStepProps } from './AgentStep';
import { Icon } from '@/components/icons/Icon';
import { KhatamStar } from '@/components/brand/KhatamStar';

export interface AgentStepsProps {
  steps: AgentStepProps[];
  className?: string;
}

export function AgentSteps({ steps, className = '' }: AgentStepsProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!steps || steps.length === 0) return null;

  const runningStep = steps.find((s) => s.running);
  const doneCount = steps.filter((s) => s.done).length;
  const isAllDone = doneCount === steps.length;

  // Determine summary title
  let summaryText = `Completed ${steps.length} ${steps.length === 1 ? 'step' : 'steps'}`;
  if (runningStep) {
    summaryText = `Working on: ${runningStep.label} (${doneCount}/${steps.length})`;
  } else if (steps[0]?.label) {
    // E.g. "Searched notes and 6 more steps"
    summaryText = steps.length > 1
      ? `${steps[0].label} (+${steps.length - 1} steps)`
      : steps[0].label;
  }

  return (
    <div className={`flex flex-col gap-2 animate-fade-up ${className}`}>
      {/* Accordion Trigger Header */}
      <button
        type="button"
        aria-expanded={isExpanded}
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center justify-between gap-3 p-2.5 px-3.5 rounded-xl border border-line bg-surface-2/60 hover:bg-surface-2 transition-colors cursor-pointer text-start select-none w-full max-w-lg"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="shrink-0 w-5 h-5 flex items-center justify-center">
            {runningStep ? (
              <span className="animate-spin-slow text-gold">
                <KhatamStar size={18} strokeWidth={2.2} />
              </span>
            ) : isAllDone ? (
              <span className="w-4.5 h-4.5 rounded-full flex items-center justify-center bg-accent-soft text-accent-text">
                <Icon name="check" size={11} strokeWidth={3} />
              </span>
            ) : (
              <span className="w-2 h-2 rounded-full bg-line" />
            )}
          </span>

          <span className="text-caption font-medium text-ink truncate">
            {summaryText}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 text-micro text-muted">
          <span>{isExpanded ? 'Hide details' : 'View steps'}</span>
          <Icon
            name={isExpanded ? 'chevron-up' : 'chevron-down'}
            size={14}
            strokeWidth={2}
          />
        </div>
      </button>

      {/* Accordion Content: only visible when user clicks */}
      {isExpanded && (
        <div className="flex flex-col gap-2 p-3.5 px-4 rounded-xl border border-line bg-surface/40 animate-fade-down max-w-lg">
          {steps.map((st, i) => (
            <AgentStep key={i} {...st} />
          ))}
        </div>
      )}
    </div>
  );
}
