'use client';

import React, { useState } from 'react';
import { RequestedWorkItem as RequestedWorkItemType } from '@/types/task';
import { DueDateChip } from './DueDateChip';
import { Icon } from '@/components/icons/Icon';

export interface RequestedWorkItemProps {
  item: RequestedWorkItemType;
  index: number;
  onToggle?: (title: string, completed: boolean) => void;
  className?: string;
}

export function RequestedWorkItem({
  item,
  index,
  onToggle,
  className = '',
}: RequestedWorkItemProps) {
  const [completed, setCompleted] = useState(item.completed || false);
  const delaySec = item.delay || `${(0.08 * index + 0.3).toFixed(2)}s`;

  const handleToggle = () => {
    const nextState = !completed;
    setCompleted(nextState);
    if (onToggle) onToggle(item.title, nextState);
  };

  return (
    <div
      className={`flex gap-3 items-start py-3 border-t border-line animate-fade-up first:border-t-0 ${className}`}
      style={{ animationDelay: delaySec }}
    >
      {/* Checkbox button */}
      <button
        type="button"
        aria-label={`Toggle ${item.title}`}
        onClick={handleToggle}
        className={`shrink-0 w-5.5 h-5.5 mt-0.5 rounded-md border transition-colors flex items-center justify-center cursor-pointer ${
          completed
            ? 'bg-accent border-accent text-accent-ink'
            : 'border-muted hover:border-ink bg-transparent'
        }`}
      >
        {completed && <Icon name="check" size={12} strokeWidth={2.5} />}
      </button>

      {/* Item info */}
      <div className="flex-1 min-w-0 flex flex-col gap-1.5">
        <div
          dir="auto"
          className={`text-caption font-medium leading-snug transition-opacity ${
            completed ? 'line-through text-muted' : 'text-ink'
          }`}
        >
          {item.title}
        </div>

        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-micro text-muted">
          <span className="text-accent-text font-medium font-mono">
            ▸ {item.at}
          </span>
          <span>Owner: not specified</span>

          {item.hasDue && item.due && (
            <DueDateChip due={item.due} />
          )}
        </div>
      </div>
    </div>
  );
}
