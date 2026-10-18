'use client';

import React, { useState } from 'react';
import { Icon } from '@/components/icons/Icon';

export interface ChatHeaderProps {
  title?: string;
  subtitle?: string;
  onReplay?: () => void;
  onNewChat?: () => void;
  className?: string;
}

export function ChatHeader({
  title = 'Pending requests this week',
  subtitle = 'K2 Horizon · reads only your private notes',
  onReplay,
  onNewChat,
  className = '',
}: ChatHeaderProps) {
  const [scope, setScope] = useState<'Workspace' | 'This note'>('Workspace');
  const scopes: Array<'Workspace' | 'This note'> = ['Workspace', 'This note'];

  return (
    <header
      className={`flex flex-wrap items-center justify-between gap-3 p-4.5 px-9 border-b border-line ${className}`}
    >
      <div className="flex flex-col gap-0.5">
        <h1 className="m-0 font-display font-semibold text-headline">
          {title}
        </h1>
        <span className="text-caption text-muted">
          {subtitle}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        {/* Scopes pill switcher */}
        <div className="flex gap-1 p-1 rounded-xl bg-surface-2">
          {scopes.map((sc) => {
            const isActive = scope === sc;
            return (
              <button
                key={sc}
                type="button"
                aria-pressed={isActive}
                onClick={() => setScope(sc)}
                className={`h-8.5 px-3.5 rounded-lg border-0 text-caption cursor-pointer transition-all ${
                  isActive
                    ? 'bg-surface text-ink font-medium shadow-xs'
                    : 'bg-transparent text-muted hover:text-ink font-normal'
                }`}
              >
                {sc}
              </button>
            );
          })}
        </div>

        {/* New chat action */}
        {onNewChat && (
          <button
            type="button"
            onClick={onNewChat}
            className="flex items-center gap-1.5 h-10.5 px-3.5 rounded-xl border border-line bg-surface text-ink text-caption font-semibold hover:bg-surface-2 transition-colors cursor-pointer shadow-xs"
          >
            <Icon name="plus" size={16} strokeWidth={2.2} />
            <span>New chat</span>
          </button>
        )}

        {/* Replay run button */}
        <button
          type="button"
          onClick={onReplay}
          className="flex items-center gap-1.5 h-10.5 px-3.5 rounded-xl border border-line bg-transparent text-ink text-caption font-medium hover:bg-surface-2 transition-colors cursor-pointer"
        >
          <Icon name="refresh" size={16} strokeWidth={2} />
          <span>Replay run</span>
        </button>
      </div>
    </header>
  );
}
