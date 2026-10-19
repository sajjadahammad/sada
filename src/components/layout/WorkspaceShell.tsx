'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { AppSidebar } from '@/components/layout/AppSidebar';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { Icon } from '@/components/icons/Icon';
import { LogoMark } from '@/components/brand/LogoMark';
import { MobileTabBar } from '@/components/layout/MobileTabBar';
import { useUser } from '@/lib/supabase/useUser';
import { useNotes, useTasks } from '@/lib/swr';

export interface WorkspaceShellProps {
  currentRoute?: 'notes' | 'tasks' | 'settings' | 'chat';
  headerCenter?: React.ReactNode;
  /** On a phone the centre slot (e.g. search) gets its own full-width row; pages whose title repeats their heading leave it off. */
  showCenterOnMobile?: boolean;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

export function WorkspaceShell({
  currentRoute = 'notes',
  headerCenter,
  showCenterOnMobile = false,
  headerActions,
  children,
}: WorkspaceShellProps) {
  const { user, signOut } = useUser();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const { notes } = useNotes();
  const { rawTasks } = useTasks();

  // Compute dynamic tags from real user notes
  const dynamicTags = useMemo<string[]>(() => {
    const tagSet = new Set<string>();
    notes.forEach((n) => {
      if (n.lang) tagSet.add(n.lang.toLowerCase());
      if (Array.isArray(n.tags)) {
        n.tags.forEach((t) => tagSet.add(t.replace(/^#\s*/, '')));
      }
    });
    return Array.from(tagSet);
  }, [notes]);

  // Total recorded duration
  const totalDuration = useMemo(() => {
    return notes.reduce((acc, n) => acc + (n.durationSeconds || 0), 0);
  }, [notes]);

  // Pending tasks count for badge
  const pendingCount = useMemo(() => {
    return rawTasks.filter((t) => t.status !== 'completed').length;
  }, [rawTasks]);

  return (
    <div
      data-sada="1"
      className="w-full min-h-screen bg-bg text-ink font-ui flex flex-col md:flex-row overflow-x-hidden"
    >
      {/* Persistent Left Sidebar across all workspace views */}
      <AppSidebar
        currentRoute={currentRoute}
        tags={dynamicTags}
        tasksCount={pendingCount}
        totalDurationSeconds={totalDuration}
        className="hidden md:flex"
      />

      {/* Main Workspace Frame */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen pb-18 md:pb-0">
        {/* Unified Top Header Bar */}
        <header className="px-4 sm:px-10 py-2.5 md:py-0 md:h-18 border-b border-line flex flex-wrap md:flex-nowrap items-center justify-between gap-x-3 gap-y-2.5 bg-surface select-none sticky top-0 z-20">
          <Link href="/notes" aria-label="Sada home" className="md:hidden shrink-0 focus:outline-none">
            <LogoMark size={34} />
          </Link>

          <div
            className={`${showCenterOnMobile ? 'order-last w-full' : 'hidden'} md:block md:order-none md:w-auto md:flex-1 md:max-w-xl min-w-0`}
          >
            {headerCenter}
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0 ms-auto md:ms-0">
            {headerActions}

            <Link
              href="/chat"
              aria-label="Ask Sada"
              className="h-10 px-3 sm:px-4 rounded-xl border border-line bg-surface text-ink text-caption font-medium hover:bg-surface-2 transition-colors flex items-center gap-2 no-underline"
            >
              <Icon name="chat" size={16} />
              <span className="hidden sm:inline">Ask Sada</span>
            </Link>

            <ThemeToggle />

            {/* User Profile Avatar Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowUserMenu((prev) => !prev)}
                className="w-10 h-10 rounded-full bg-surface-2 border border-line text-ink flex items-center justify-center font-display font-semibold text-caption cursor-pointer hover:border-muted transition-colors"
                aria-label="User account menu"
              >
                {user?.email ? user.email.slice(0, 2).toUpperCase() : 'U'}
              </button>

              {showUserMenu && (
                <div className="absolute end-0 top-12 w-56 rounded-xl bg-surface border border-line p-2 shadow-lg flex flex-col gap-1 z-50 animate-fade-up">
                  <div className="px-3 py-2 text-caption">
                    <p className="m-0 font-semibold truncate">
                      {user?.user_metadata?.full_name || 'My Account'}
                    </p>
                    <p className="m-0 text-micro text-muted truncate">
                      {user?.email || 'Logged in'}
                    </p>
                  </div>
                  <div className="h-px bg-line my-1" />
                  <Link
                    href="/settings"
                    onClick={() => setShowUserMenu(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-caption text-ink hover:bg-surface-2 transition-colors no-underline font-medium"
                  >
                    <Icon name="settings" size={16} />
                    <span>Settings</span>
                  </Link>
                  <div className="h-px bg-line my-1" />
                  <button
                    type="button"
                    onClick={() => signOut()}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-caption text-red hover:bg-surface-2 transition-colors cursor-pointer w-full text-start border-0 bg-transparent font-medium"
                  >
                    <Icon name="delete" size={16} />
                    <span>Sign out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Main Content Area */}
        {children}
      </div>

      <MobileTabBar currentRoute={currentRoute} tasksCount={pendingCount} />
    </div>
  );
}
