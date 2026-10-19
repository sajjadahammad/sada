'use client';

import React, { useState } from 'react';
import { Icon } from '@/components/icons/Icon';

import { ModelSelector } from './ModelSelector';
import { useWorkspaceUIStore } from '@/lib/client-store';
import { IFM_MODELS } from '@/lib/models';

export interface ChatHeaderProps {
  title?: string;
  subtitle?: string;
  onReplay?: () => void;
  onNewChat?: () => void;
  onDeleteChat?: () => void;
  className?: string;
}

export function ChatHeader({
  title = 'Chat with Sada',
  subtitle,
  onReplay,
  onNewChat,
  onDeleteChat,
  className = '',
}: ChatHeaderProps) {
  const [scope, setScope] = useState<'Workspace' | 'This note'>('Workspace');
  const scopes: Array<'Workspace' | 'This note'> = ['Workspace', 'This note'];

  const selectedModelId = useWorkspaceUIStore((s) => s.selectedModel);
  const activeModel = IFM_MODELS.find((m) => m.id === selectedModelId) || IFM_MODELS[0];
  const effectiveSubtitle = subtitle || `${activeModel.shortName} · reads only your private notes`;

  return (
    <header
      className={`flex flex-wrap items-center justify-between gap-3 p-4.5 px-9 border-b border-line ${className}`}
    >
      <div className="flex flex-col gap-0.5">
        <h1 className="m-0 font-display font-semibold text-headline">
          {title}
        </h1>
        <span className="text-caption text-muted">
          {effectiveSubtitle}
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

        {/* IFM Model Selector */}
        <ModelSelector />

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

        {/* Delete conversation action */}
        {onDeleteChat && (
          <button
            type="button"
            onClick={onDeleteChat}
            aria-label="Delete this conversation"
            className="w-10.5 h-10.5 rounded-xl border border-line bg-surface text-muted hover:text-red hover:bg-red-soft/40 transition-colors flex items-center justify-center cursor-pointer shadow-xs"
          >
            <Icon name="delete" size={17} />
          </button>
        )}
      </div>
    </header>
  );
}
