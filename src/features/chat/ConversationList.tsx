'use client';

import React from 'react';
import Link from 'next/link';
import { ConversationItem } from '@/types/chat';
import { Icon } from '@/components/icons/Icon';

export interface ConversationListProps {
  conversations: ConversationItem[];
  activeId?: string;
  onSelect?: (id: string) => void;
  onNewChat?: () => void;
  className?: string;
}

export function ConversationList({
  conversations,
  activeId,
  onSelect,
  onNewChat,
  className = '',
}: ConversationListProps) {
  return (
    <aside
      className={`w-70 shrink-0 box-border p-6 px-4.5 bg-surface border-e border-line flex flex-col gap-4 select-none ${className}`}
    >
      <div className="flex items-center justify-between px-1.5">
        <h2 className="m-0 font-display font-semibold text-headline">
          Conversations
        </h2>
        <button
          type="button"
          onClick={onNewChat}
          aria-label="New conversation"
          className="w-10 h-10 rounded-xl border border-line bg-transparent text-ink hover:bg-surface-2 transition-colors flex items-center justify-center cursor-pointer"
        >
          <Icon name="plus" size={18} strokeWidth={2} />
        </button>
      </div>

      {conversations.length === 0 ? (
        <div className="py-8 text-center text-caption text-muted flex flex-col items-center justify-center gap-1.5 px-3">
          <p className="m-0 font-medium">No conversations yet</p>
          <span className="text-micro text-muted">
            Tap + to ask questions and extract tasks from your voice notes.
          </span>
        </div>
      ) : (
        <div className="flex flex-col gap-1">
          {conversations.map((c, i) => {
            const isActive = c.id === activeId || c.active;
            const delaySec = c.delay || `${(0.06 * i).toFixed(2)}s`;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelect && onSelect(c.id)}
                className={`flex flex-col gap-1 p-3 px-3.5 rounded-input text-start border-0 text-ink cursor-pointer transition-colors animate-fade-up ${
                  isActive
                    ? 'bg-accent-soft text-accent-text font-medium'
                    : 'bg-transparent hover:bg-surface-2 font-normal'
                }`}
                style={{ animationDelay: delaySec }}
              >
                <span
                  dir="auto"
                  className="text-caption font-medium truncate w-full"
                >
                  {c.title}
                </span>

                <span className="flex items-center gap-1.5 text-micro text-muted">
                  {c.live && (
                    <span
                      className="w-1.75 h-1.75 rounded-full bg-gold animate-pulse-slow"
                      aria-hidden="true"
                    />
                  )}
                  {c.meta || 'Recent'}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </aside>
  );
}
