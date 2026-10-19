'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { LogoMark } from '@/components/brand/LogoMark';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { Icon } from '@/components/icons/Icon';
import { useUser } from '@/lib/supabase/useUser';

export interface TopNavProps {
  currentRoute?: 'notes' | 'chat' | 'tasks';
  className?: string;
}

export function TopNav({ currentRoute = 'notes', className = '' }: TopNavProps) {
  const { user, signOut } = useUser();
  const [showMenu, setShowMenu] = useState(false);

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
          href="/tasks"
          className={`py-2 px-3.5 rounded-xl text-body font-medium transition-colors ${
            currentRoute === 'tasks'
              ? 'bg-accent-soft text-accent-text font-medium'
              : 'text-muted hover:text-ink hover:bg-surface-2'
          }`}
        >
          Tasks
        </Link>
      </nav>

      <div className="flex-1" />

      <div className="flex items-center gap-2.5">
        <ThemeToggle />
        <Link
          href="/notes/new"
          className="flex items-center gap-2 h-11 px-4.5 rounded-xl text-body font-semibold bg-accent text-accent-ink hover:opacity-95 shadow-xs transition-opacity"
        >
          <Icon name="record" size={18} strokeWidth={2} />
          <span>New note</span>
        </Link>

        {/* User Account Button */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowMenu(!showMenu)}
            aria-label="Account"
            className="w-10 h-10 rounded-xl border border-line bg-surface text-ink text-body font-semibold flex items-center justify-center cursor-pointer hover:bg-surface-2 transition-colors"
          >
            {user?.email ? user.email[0].toUpperCase() : 'S'}
          </button>

          {showMenu && (
            <div className="absolute right-0 top-12 w-60 p-4 rounded-card bg-surface border border-line shadow-md flex flex-col gap-3 z-50 animate-fade-up">
              <div className="flex flex-col gap-0.5">
                <span className="text-caption font-semibold text-ink truncate">
                  {user?.user_metadata?.full_name || (user?.email ? user.email.split('@')[0] : 'Guest User')}
                </span>
                <span className="text-micro text-muted truncate">
                  {user?.email || 'Not signed in'}
                </span>
              </div>
              <div className="h-px bg-line" />
              <Link
                href="/settings"
                onClick={() => setShowMenu(false)}
                className="flex items-center gap-2 text-caption text-ink hover:text-accent-text transition-colors no-underline font-medium"
              >
                <Icon name="settings" size={16} />
                <span>Settings</span>
              </Link>
              <div className="h-px bg-line" />
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    setShowMenu(false);
                    signOut();
                  }}
                  className="flex items-center gap-2 text-caption text-red hover:underline cursor-pointer bg-transparent border-0 p-0 font-medium"
                >
                  <Icon name="delete" size={16} />
                  <span>Sign out</span>
                </button>
              ) : (
                <Link
                  href="/sign-in"
                  onClick={() => setShowMenu(false)}
                  className="flex items-center gap-2 text-caption text-accent-text hover:underline no-underline font-medium"
                >
                  <span>Sign in with Supabase</span>
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
