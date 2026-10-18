'use client';

import React from 'react';
import { RequestedWorkItem as RequestedWorkItemType } from '@/types/task';
import { RequestedWorkItem } from './RequestedWorkItem';

export interface RequestedWorkListProps {
  items: RequestedWorkItemType[];
  onConvertToTasks?: () => void;
  className?: string;
}

export function RequestedWorkList({
  items,
  onConvertToTasks,
  className = '',
}: RequestedWorkListProps) {
  return (
    <section
      className={`p-5.5 rounded-card-lg bg-surface border border-line flex flex-col gap-1 ${className}`}
    >
      <div className="flex items-center justify-between mb-2">
        <h2 className="m-0 font-display font-semibold text-headline">
          Requested work
        </h2>
        <span className="text-micro text-muted font-mono">
          {items.length} found
        </span>
      </div>

      <div className="flex flex-col">
        {items.map((item, index) => (
          <RequestedWorkItem key={index} item={item} index={index} />
        ))}
      </div>

      <button
        type="button"
        onClick={onConvertToTasks}
        className="mt-2.5 h-11.5 rounded-xl border-0 bg-accent text-accent-ink text-body font-semibold hover:opacity-90 transition-opacity cursor-pointer shadow-xs"
      >
        Turn into {items.length} tasks
      </button>

      <div className="text-micro text-muted text-center pt-1.5">
        Owners and dates stay empty unless the client said them
      </div>
    </section>
  );
}
