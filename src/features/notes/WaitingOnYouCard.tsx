'use client';

import React, { useState } from 'react';
import { WaitingTask } from '@/types/task';
import { Icon } from '@/components/icons/Icon';

export interface WaitingOnYouCardProps {
  tasks: WaitingTask[];
  isLoading?: boolean;
  onToggleTask?: (task: WaitingTask, isCompleted: boolean) => void;
  className?: string;
}

export function WaitingOnYouCard({
  tasks,
  isLoading = false,
  onToggleTask,
  className = '',
}: WaitingOnYouCardProps) {
  const [completedTitles, setCompletedTitles] = useState<Set<string>>(new Set());

  const toggleTask = (task: WaitingTask) => {
    const isNowDone = !completedTitles.has(task.title);
    setCompletedTitles((prev) => {
      const next = new Set(prev);
      if (next.has(task.title)) next.delete(task.title);
      else next.add(task.title);
      return next;
    });

    if (onToggleTask) {
      onToggleTask(task, isNowDone);
    }
  };

  const remainingCount = tasks.filter((t) => !completedTitles.has(t.title)).length;

  return (
    <section
      className={`p-5.5 rounded-2xl bg-surface border border-line flex flex-col gap-3.5 ${className}`}
    >
      <div className="flex items-center justify-between">
        <h2 className="m-0 font-display font-semibold text-headline">
          Waiting on you
        </h2>
        <span className="text-micro px-2.5 py-0.5 rounded-full bg-gold-soft text-gold font-medium">
          {isLoading ? '…' : `${remainingCount} ${remainingCount === 1 ? 'task' : 'tasks'}`}
        </span>
      </div>

      {isLoading && tasks.length === 0 ? (
        <div className="flex flex-col gap-2.5" aria-busy="true" aria-label="Loading tasks">
          {[0, 1].map((i) => (
            <div key={i} className="h-9 rounded-lg bg-surface-2 animate-pulse" />
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <div className="py-6 text-center text-caption text-muted flex flex-col items-center justify-center gap-1">
          <Icon name="check" size={20} className="text-accent mb-1" />
          <p className="m-0 font-medium">All caught up!</p>
          <span className="text-micro text-muted">No pending tasks waiting on you.</span>
        </div>
      ) : (
        <div className="flex flex-col">
          {tasks.map((task, index) => {
            const isDone = completedTitles.has(task.title);
            return (
              <div
                key={index}
                className="flex gap-3 items-start pt-3 border-t border-line first:pt-0 first:border-t-0"
              >
                <button
                  type="button"
                  aria-label={`Mark "${task.title}" done`}
                  onClick={() => toggleTask(task)}
                  className={`shrink-0 w-5.5 h-5.5 mt-0.5 rounded-md border transition-colors flex items-center justify-center cursor-pointer ${
                    isDone
                      ? 'bg-accent border-accent text-accent-ink'
                      : 'border-muted hover:border-ink bg-transparent'
                  }`}
                >
                  {isDone && <Icon name="check" size={12} strokeWidth={2.5} />}
                </button>

                <div className="flex flex-col gap-1 min-w-0">
                  <div
                    dir="auto"
                    className={`text-caption font-medium leading-snug transition-opacity ${
                      isDone ? 'line-through text-muted' : 'text-ink'
                    }`}
                  >
                    {task.title}
                  </div>
                  <div className="text-micro text-muted">
                    {task.source}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
