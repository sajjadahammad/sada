'use client';

import React from 'react';
import { ProposedTaskItem, ApprovalDecision } from '@/types/chat';
import { Icon } from '@/components/icons/Icon';

export interface ApprovalCardProps {
  proposed: ProposedTaskItem[];
  decision: ApprovalDecision;
  onApprove: () => void;
  onReject: () => void;
  onReplay?: () => void;
  onEdit?: () => void;
  className?: string;
}

export function ApprovalCard({
  proposed,
  decision,
  onApprove,
  onReject,
  onReplay,
  onEdit,
  className = '',
}: ApprovalCardProps) {
  const isTaskUpdate = proposed[0]?.kind === 'task_update';
  const isSummary = proposed[0]?.kind === 'summary';
  const isPending = decision === 'pending';
  const isApproved = decision === 'approved';
  const isRejected = decision === 'rejected';

  const statusMap = {
    pending: { label: 'Awaiting approval', bg: 'bg-gold-soft', fg: 'text-gold' },
    approved: { label: 'Saved', bg: 'bg-accent-soft', fg: 'text-accent-text' },
    rejected: { label: 'Rejected', bg: 'bg-red-soft', fg: 'text-red' },
  }[decision];

  return (
    <section
      aria-label="Approval needed"
      className={`mt-1.5 rounded-2xl bg-surface border border-line overflow-hidden animate-rise ${className}`}
    >
      {/* Top Banner Header */}
      <div className="flex items-center justify-between gap-3 p-3.5 px-4.5 bg-surface-2">
        <div className="flex items-center gap-2.5">
          <Icon name={isSummary ? 'notes' : 'tasks'} size={18} className="text-gold" />
          <span className="text-body font-semibold">
            {isSummary ? 'Save summary' : isTaskUpdate ? 'Update task' : `Create ${proposed.length} tasks`}
          </span>
        </div>

        <span
          className={`flex items-center gap-1.5 text-micro py-0.5 px-2.5 rounded-full font-medium ${statusMap.bg} ${statusMap.fg}`}
        >
          {isPending && (
            <span
              className="w-1.75 h-1.75 rounded-full bg-current animate-pulse-slow"
              aria-hidden="true"
            />
          )}
          {statusMap.label}
        </span>
      </div>

      {/* Proposed Items List */}
      <div className="flex flex-col">
        {proposed.map((p, index) => (
          <div
            key={index}
            className="flex flex-wrap items-center gap-x-4 gap-y-1.5 p-3 px-4.5 border-t border-line text-caption leading-relaxed animate-fade-up"
            style={{ animationDelay: p.delay || `${(0.1 * index + 0.15).toFixed(2)}s` }}
          >
            {isApproved && (
              <span className="w-5 h-5 rounded-full flex items-center justify-center bg-accent text-accent-ink animate-pop">
                <Icon name="check" size={12} strokeWidth={3} />
              </span>
            )}

            <span
              className={`flex-1 basis-60 font-medium text-body ${
                isRejected ? 'line-through text-muted' : 'text-ink'
              }`}
            >
              {p.title}
            </span>

            {!isSummary && (
              <span className="text-muted text-caption">
                {isTaskUpdate ? 'Changes' : 'Due'}: <span dir="auto" className="text-ink font-medium">{p.due}</span>
              </span>
            )}

            <span className="text-muted text-caption">
              {isSummary ? 'Note' : isTaskUpdate ? 'Task' : 'Source'}:{' '}
              <span dir="auto" className={isSummary ? 'text-ink font-medium' : 'font-mono'}>{p.src}</span>
            </span>
          </div>
        ))}
      </div>

      {/* Decision Actions Bar */}
      {isPending && (
        <div className="flex flex-wrap items-center gap-2 p-3.5 px-4.5 border-t border-line">
          <button
            type="button"
            onClick={onApprove}
            className="h-10.5 px-4.5 rounded-xl border-0 bg-accent text-accent-ink text-body font-semibold cursor-pointer hover:opacity-90 transition-opacity"
          >
            Approve
          </button>

          <button
            type="button"
            onClick={onEdit}
            className="h-10.5 px-4.5 rounded-xl border border-line bg-transparent text-ink text-body font-normal cursor-pointer hover:bg-surface-2 transition-colors"
          >
            Edit
          </button>

          <button
            type="button"
            onClick={onReject}
            className="h-10.5 px-4.5 rounded-xl border-0 bg-transparent text-red text-body font-normal cursor-pointer hover:bg-red-soft/30 transition-colors"
          >
            Reject
          </button>

          <span className="flex-1 basis-50 text-end text-micro text-muted">
            Nothing is saved until you approve
          </span>
        </div>
      )}

      {/* Decided Confirmation Bar */}
      {!isPending && (
        <div className="flex items-center gap-2.5 p-3.5 px-4.5 border-t border-line text-caption animate-fade-up">
          <span className="flex-1 text-ink font-medium">
            {isApproved
              ? isSummary
                ? 'Summary saved to the note.'
                : isTaskUpdate ? 'Task updated.' : `${proposed.length} tasks saved to Tasks.`
              : 'Rejected. Nothing was saved.'}
          </span>
          {onReplay && (
            <button
              type="button"
              onClick={onReplay}
              className="h-8.5 px-3 rounded-lg border border-line bg-transparent text-ink text-micro cursor-pointer hover:bg-surface-2 transition-colors"
            >
              Replay run
            </button>
          )}
        </div>
      )}
    </section>
  );
}
