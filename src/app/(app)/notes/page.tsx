'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AppSidebar } from '@/components/layout/AppSidebar';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { Icon } from '@/components/icons/Icon';
import { HeroCard } from '@/features/notes/HeroCard';
import { NoteList } from '@/features/notes/NoteList';
import { WaitingOnYouCard } from '@/features/notes/WaitingOnYouCard';
import { AskSuggestionsCard } from '@/features/notes/AskSuggestionsCard';
import { mockNotes } from '@/mocks/notes';
import { mockWaitingTasks } from '@/mocks/tasks';

export default function NotesPage() {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredNotes = searchQuery.trim()
    ? mockNotes.filter(
        (n) =>
          n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          n.folder.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (n.text && n.text.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : mockNotes;

  return (
    <div
      data-sada="1"
      className="w-full min-h-screen flex flex-col md:flex-row bg-bg text-ink font-ui"
    >
      {/* App Sidebar */}
      <AppSidebar currentRoute="notes" className="hidden md:flex" />

      {/* Main Content Area */}
      <main className="flex-1 basis-140 min-w-0 p-7 px-6 sm:px-10 pb-12 flex flex-col gap-7">
        {/* Top Search & Actions Bar */}
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex-1 basis-80 flex items-center gap-2.5 px-4 h-12 rounded-input bg-surface border border-line focus-within:border-accent transition-colors">
            <Icon name="search" size={18} className="text-muted shrink-0" />
            <span className="sr-only">Search notes</span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notes, transcripts, tags… ابحث في ملاحظاتك"
              className="flex-1 min-w-0 border-0 bg-transparent text-body text-ink outline-none placeholder:text-muted"
            />
          </label>

          <Link
            href="/chat"
            className="flex items-center gap-2 h-12 px-4.5 rounded-input border border-line bg-surface text-ink text-body font-medium hover:bg-surface-2 transition-colors"
          >
            <Icon name="chat" size={18} />
            <span>Ask Sada</span>
          </Link>

          <ThemeToggle />

          <button
            type="button"
            aria-label="Account"
            className="w-12 h-12 rounded-t-full rounded-b-xl border-0 bg-gold text-surface font-display text-lg font-semibold flex items-center justify-center cursor-pointer select-none"
          >
            S
          </button>
        </div>

        {/* Hero Section */}
        <HeroCard />

        {/* Notes and Side Panels */}
        <div className="flex flex-col lg:flex-row gap-7 items-start">
          <NoteList initialNotes={filteredNotes} />

          <aside className="w-full lg:w-75 shrink-0 flex flex-col gap-5">
            <WaitingOnYouCard tasks={mockWaitingTasks} />
            <AskSuggestionsCard />
          </aside>
        </div>
      </main>
    </div>
  );
}
