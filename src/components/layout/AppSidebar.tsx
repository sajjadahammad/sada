'use client';

import React from 'react';
import Link from 'next/link';
import { LogoMark } from '@/components/brand/LogoMark';
import { Wordmark } from '@/components/brand/Wordmark';
import { Icon } from '@/components/icons/Icon';
import { FolderItem } from '@/types/note';
import { FolderList } from '@/features/notes/FolderList';
import { TagList } from '@/features/notes/TagList';
import { UsageMeter } from '@/features/notes/UsageMeter';

export interface AppSidebarProps {
  currentRoute?: 'notes' | 'chat' | 'tasks' | 'settings';
  folders?: FolderItem[];
  tags?: string[];
  tasksCount?: number;
  totalDurationSeconds?: number;
  className?: string;
}

export function AppSidebar({
  currentRoute = 'notes',
  folders = [],
  tags = [],
  tasksCount = 0,
  totalDurationSeconds = 0,
  className = '',
}: AppSidebarProps) {
  const navItems = [
    { label: 'Notes', href: '/notes', icon: 'notes' as const, key: 'notes' },
    { label: 'Chat', href: '/chat', icon: 'chat' as const, key: 'chat' },
    {
      label: 'Tasks',
      href: '/notes#tasks',
      icon: 'tasks' as const,
      key: 'tasks',
      badge: tasksCount > 0 ? tasksCount.toString() : undefined,
    },
    { label: 'Settings', href: '/notes#settings', icon: 'settings' as const, key: 'settings' },
  ];

  const usedMinutes = Math.ceil(totalDurationSeconds / 60);

  return (
    <aside
      className={`w-60 shrink-0 box-border p-7 px-5 bg-surface border-e border-line flex flex-col gap-7 select-none ${className}`}
    >
      {/* Brand Header */}
      <Link href="/notes" className="flex items-center gap-3 px-2 focus:outline-none">
        <LogoMark size={36} />
        <Wordmark size="md" />
      </Link>

      {/* Main Nav */}
      <nav aria-label="Main" className="flex flex-col gap-1">
        {navItems.map((item) => {
          const isActive = currentRoute === item.key;
          return (
            <Link
              key={item.key}
              href={item.href}
              className={`flex items-center gap-3 py-2.5 px-3.5 rounded-xl text-body font-medium transition-colors ${
                isActive
                  ? 'bg-accent-soft text-accent-text font-medium'
                  : 'text-ink hover:bg-surface-2'
              }`}
            >
              <Icon name={item.icon} size={20} />
              <span className="flex-1">{item.label}</span>
              {item.badge && (
                <span className="text-micro px-2 py-0.5 rounded-full bg-gold-soft text-gold font-mono font-medium">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Dynamic Real Folders List */}
      {folders.length > 0 && <FolderList folders={folders} />}

      {/* Dynamic Real Tags List */}
      {tags.length > 0 && <TagList tags={tags} />}

      {/* Real Daily Quota Usage Meter */}
      <div className="mt-auto">
        <UsageMeter usedMin={Math.max(1, usedMinutes)} totalMin={30} />
      </div>
    </aside>
  );
}
