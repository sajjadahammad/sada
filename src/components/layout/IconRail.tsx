import React from 'react';
import Link from 'next/link';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { Icon } from '@/components/icons/Icon';
import { LogoMark } from '@/components/brand/LogoMark';

export interface IconRailProps {
  currentRoute?: 'notes' | 'chat' | 'tasks' | 'settings';
  className?: string;
}

export function IconRail({
  currentRoute = 'chat',
  className = '',
}: IconRailProps) {
  return (
    <nav
      aria-label="Main"
      className={`w-21 shrink-0 box-border py-5 bg-hero-bg text-hero-ink flex flex-col items-center gap-2.5 select-none ${className}`}
    >
      {/* Brand Logo Home Link */}
      <Link
        href="/notes"
        aria-label="Sada home"
        className="mb-3.5 text-hero-ink focus:outline-none"
      >
        <LogoMark size={40} />
      </Link>

      {/* Notes Nav */}
      <Link
        href="/notes"
        aria-label="Notes"
        className={`w-13 h-13 rounded-2xl flex items-center justify-center transition-colors ${
          currentRoute === 'notes'
            ? 'bg-hero-ink text-hero-bg'
            : 'text-hero-ink hover:bg-surface/10'
        }`}
      >
        <Icon name="notes" size={22} />
      </Link>

      {/* Chat Nav (Arch Shaped Active Indicator) */}
      <Link
        href="/chat"
        aria-label="Chat"
        className={`w-13 h-13 rounded-t-full rounded-b-xl flex items-center justify-center transition-colors ${
          currentRoute === 'chat'
            ? 'bg-hero-ink text-hero-bg'
            : 'text-hero-ink hover:bg-surface/10'
        }`}
      >
        <Icon name="chat" size={22} />
      </Link>

      {/* Tasks Nav */}
      <Link
        href="/tasks"
        aria-label="Tasks"
        className={`w-13 h-13 rounded-2xl flex items-center justify-center transition-colors ${
          currentRoute === 'tasks'
            ? 'bg-hero-ink text-hero-bg'
            : 'text-hero-ink hover:bg-surface/10'
        }`}
      >
        <Icon name="tasks" size={22} />
      </Link>

      {/* Theme Toggle at Bottom */}
      <div className="mt-auto flex flex-col items-center gap-2.5">
        <ThemeToggle />

        {/* Settings Nav */}
        <Link
          href="/settings"
          aria-label="Settings"
          className={`w-13 h-13 rounded-2xl flex items-center justify-center transition-colors ${
            currentRoute === 'settings'
              ? 'bg-hero-ink text-hero-bg'
              : 'text-hero-ink hover:bg-surface/10'
          }`}
        >
          <Icon name="settings" size={22} />
        </Link>
      </div>
    </nav>
  );
}
