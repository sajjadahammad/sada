'use client';

import React from 'react';
import { ConversationItem } from '@/types/chat';
import { Icon } from '@/components/icons/Icon';

export interface ConversationListProps {
  conversations: ConversationItem[];
  activeId?: string;
  onSelect?: (id: string) => void;
  onNewChat?: () => void;
  onDelete?: (id: string, title: string) => void;
  className?: string;
}

export function ConversationList({
  conversations,
  activeId,
  onSelect,
  onNewChat,
  onDelete,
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
              <div
                key={c.id}
                className={`group relative flex items-center justify-between p-2.5 px-3 rounded-xl transition-colors cursor-pointer animate-fade-up ${
                  isActive
                    ? 'bg-accent-soft text-accent-text font-medium'
                    : 'hover:bg-surface-2 text-ink'
                }`}
                style={{ animationDelay: delaySec }}
                onClick={() => onSelect && onSelect(c.id)}
              >
                <div className="flex flex-col gap-1 min-w-0 flex-1 pe-2">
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
                </div>

                {onDelete && (
                  <button
                    type="button"
                    aria-label={`Delete conversation "${c.title}"`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(c.id, c.title);
                    }}
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-muted hover:text-red hover:bg-red-soft/40 transition-colors border-0 bg-transparent cursor-pointer opacity-0 group-hover:opacity-100"
                  >
                    <Icon name="delete" size={15} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </aside>
  );
}
