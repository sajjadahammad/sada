'use client';

import React from 'react';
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
  /** Opens the conversation list on screens too narrow to show it beside the chat. */
  onOpenConversations?: () => void;
  className?: string;
}

export function ChatHeader({
  title = 'Chat with Sada',
  subtitle,
  onReplay,
  onNewChat,
  onDeleteChat,
  onOpenConversations,
  className = '',
}: ChatHeaderProps) {
  const selectedModelId = useWorkspaceUIStore((s) => s.selectedModel);
  const activeModel = IFM_MODELS.find((m) => m.id === selectedModelId) || IFM_MODELS[0];
  const effectiveSubtitle = subtitle || `${activeModel.shortName} · reads only your private notes`;

  return (
    <header
      className={`sticky top-0 z-30 shrink-0 flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5 p-3 px-4 sm:p-4.5 sm:px-9 border-b border-line bg-surface/95 backdrop-blur-md select-none ${className}`}
    >
      {/* Title row: one line on a phone, the actions drop to their own row below */}
      <div className="flex items-center gap-2.5 min-w-0 basis-full sm:basis-0 sm:flex-1">
        {onOpenConversations && (
          <button
            type="button"
            onClick={onOpenConversations}
            aria-label="Open conversations"
            className="lg:hidden w-10.5 h-10.5 shrink-0 rounded-xl border border-line bg-surface text-ink flex items-center justify-center cursor-pointer hover:bg-surface-2 transition-colors shadow-xs"
          >
            <Icon name="chat" size={18} />
          </button>
        )}
        <div className="flex flex-col gap-0.5 min-w-0">
          <h1 dir="auto" className="m-0 font-display font-semibold text-headline truncate">
            {title}
          </h1>
          <span className="hidden sm:block text-caption text-muted truncate">{effectiveSubtitle}</span>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5 w-full sm:w-auto">
        {/* IFM Model Selector */}
        <ModelSelector />

        <span className="flex-1 sm:hidden" />

        {/* New chat action */}
        {onNewChat && (
          <button
            type="button"
            onClick={onNewChat}
            aria-label="New chat"
            className="flex items-center justify-center gap-1.5 h-10.5 w-10.5 sm:w-auto sm:px-3.5 rounded-xl border border-line bg-surface text-ink text-caption font-semibold hover:bg-surface-2 transition-colors cursor-pointer shadow-xs"
          >
            <Icon name="plus" size={16} strokeWidth={2.2} />
            <span className="hidden sm:inline">New chat</span>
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
