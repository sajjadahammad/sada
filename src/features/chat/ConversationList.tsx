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
  activeId = 'c1',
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

      <div className="flex flex-col gap-1">
        {conversations.map((c, i) => {
          const isActive = c.id === activeId || c.active;
          const delaySec = c.delay || `${(0.06 * i).toFixed(2)}s`;
          return (
            <Link
              key={c.id}
              href={`/chat/${c.id}`}
              onClick={(e) => {
                if (onSelect) {
                  e.preventDefault();
                  onSelect(c.id);
                }
              }}
              className={`flex flex-col gap-1 p-3 px-3.5 rounded-input text-ink no-underline transition-colors animate-fade-up ${
                isActive
                  ? 'bg-accent-soft text-accent-text font-medium'
                  : 'hover:bg-surface-2 font-normal'
              }`}
              style={{ animationDelay: delaySec }}
            >
              <span
                dir="auto"
                className="text-caption font-medium truncate"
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
                {c.meta}
              </span>
            </Link>
          );
        })}
      </div>
    </aside>
  );
}
