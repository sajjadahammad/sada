'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { AppSidebar } from '@/components/layout/AppSidebar';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { Icon } from '@/components/icons/Icon';
import { useUser } from '@/lib/supabase/useUser';
import { useNotes, useTasks } from '@/lib/swr';
import { FolderItem } from '@/types/note';

export interface WorkspaceShellProps {
  currentRoute?: 'notes' | 'tasks' | 'settings' | 'chat';
  headerCenter?: React.ReactNode;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

export function WorkspaceShell({
  currentRoute = 'notes',
  headerCenter,
  headerActions,
  children,
}: WorkspaceShellProps) {
  const { user, signOut } = useUser();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const { notes } = useNotes();
  const { rawTasks } = useTasks();

  // Compute dynamic folders from real user notes
  const dynamicFolders = useMemo<FolderItem[]>(() => {
    const counts: Record<string, number> = {};
    notes.forEach((n) => {
      const f = n.folder || 'Recent Recordings';
      counts[f] = (counts[f] || 0) + 1;
    });
    return Object.entries(counts).map(([name, count]) => ({
      name,
      count,
    }));
  }, [notes]);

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
        folders={dynamicFolders}
        tags={dynamicTags}
        tasksCount={pendingCount}
        totalDurationSeconds={totalDuration}
        className="hidden md:flex"
      />

      {/* Main Workspace Frame */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        {/* Unified Top Header Bar */}
        <header className="h-18 px-7 sm:px-10 border-b border-line flex items-center justify-between gap-4 bg-surface select-none sticky top-0 z-20">
          <div className="flex-1 max-w-xl min-w-0">
            {headerCenter}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {headerActions}

            <Link
              href="/chat"
              className="h-10 px-4 rounded-xl border border-line bg-surface text-ink text-caption font-medium hover:bg-surface-2 transition-colors flex items-center gap-2 no-underline"
            >
              <Icon name="chat" size={16} />
              <span>Ask Sada</span>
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
    </div>
  );
}
