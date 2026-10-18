import React from 'react';
import Link from 'next/link';
import { LogoMark } from '@/components/brand/LogoMark';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { Icon } from '@/components/icons/Icon';

export interface TopNavProps {
  currentRoute?: 'notes' | 'chat' | 'tasks';
  className?: string;
}

export function TopNav({ currentRoute = 'notes', className = '' }: TopNavProps) {
  return (
    <header
      className={`flex flex-wrap items-center gap-4 py-4 px-6 sm:px-10 bg-surface border-b border-line select-none ${className}`}
    >
      <Link href="/notes" className="flex items-center gap-2.5 text-ink focus:outline-none">
        <LogoMark size={32} />
        <span className="font-display text-title-sm font-semibold">Sada</span>
      </Link>

      <nav aria-label="Main" className="flex flex-wrap gap-1 ms-4">
        <Link
          href="/notes"
          className={`py-2 px-3.5 rounded-xl text-body font-medium transition-colors ${
            currentRoute === 'notes'
              ? 'bg-accent-soft text-accent-text font-medium'
              : 'text-muted hover:text-ink hover:bg-surface-2'
          }`}
        >
          Notes
        </Link>
        <Link
          href="/chat"
          className={`py-2 px-3.5 rounded-xl text-body font-medium transition-colors ${
            currentRoute === 'chat'
              ? 'bg-accent-soft text-accent-text font-medium'
              : 'text-muted hover:text-ink hover:bg-surface-2'
          }`}
        >
          Chat
        </Link>
        <Link
          href="/notes#tasks"
          className="py-2 px-3.5 rounded-xl text-body font-medium text-muted hover:text-ink hover:bg-surface-2 transition-colors"
        >
          Tasks
        </Link>
      </nav>

      <div className="flex-1" />

      <div className="flex items-center gap-2">
        <ThemeToggle />
        <Link
          href="/notes/new"
          className="flex items-center gap-2 h-11 px-4.5 rounded-xl text-body font-semibold bg-accent text-accent-ink hover:opacity-95 shadow-xs transition-opacity"
        >
          <Icon name="record" size={18} strokeWidth={2} />
          <span>New note</span>
        </Link>
      </div>
    </header>
  );
}
