'use client';

import React from 'react';
import Link from 'next/link';
import { TopNav } from '@/components/layout/TopNav';
import { NoteHeader } from '@/features/transcript/NoteHeader';
import { AudioPlayer } from '@/features/transcript/AudioPlayer';
import { SegmentList } from '@/features/transcript/SegmentList';
import { SummaryCard } from '@/features/ai-panel/SummaryCard';
import { RequestedWorkList } from '@/features/ai-panel/RequestedWorkList';
import { Icon } from '@/components/icons/Icon';
import { mockSegments } from '@/mocks/segments';
import { mockRequestedWork } from '@/mocks/tasks';

export default function NoteDetailPage() {
  return (
    <div
      data-sada="1"
      className="w-full min-h-screen bg-bg text-ink font-ui flex flex-col"
    >
      <TopNav currentRoute="notes" />

      <div className="w-full max-w-350 mx-auto box-border p-7 px-6 sm:px-10 pb-12 flex flex-col lg:flex-row gap-7 items-start">
        {/* Main Transcript Column */}
        <main className="flex-1 basis-150 min-w-0 flex flex-col gap-5">
          <NoteHeader />
          <AudioPlayer />
          <SegmentList segments={mockSegments} />
        </main>

        {/* Right AI & Work Panel */}
        <aside className="w-full lg:w-85 shrink-0 flex flex-col gap-4.5">
          <SummaryCard />
          <RequestedWorkList items={mockRequestedWork} />

          {/* Ask About This Note Card */}
          <Link
            href="/chat"
            className="flex items-center gap-3 p-4 px-4.5 rounded-card bg-surface-2 text-ink no-underline hover:border-line border border-transparent transition-all"
          >
            <Icon name="chat" size={20} />
            <span className="flex-1 text-caption font-medium">
              Ask about this note
            </span>
            <Icon name="forward" size={18} strokeWidth={2} />
          </Link>
        </aside>
      </div>
    </div>
  );
}
