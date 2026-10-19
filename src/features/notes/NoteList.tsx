'use client';

import React, { useState } from 'react';
import { NoteItem } from '@/types/note';
import { NoteCard } from './NoteCard';
import { NoteFilters, NoteFilterOption } from './NoteFilters';
import { Icon } from '@/components/icons/Icon';

export interface NoteListProps {
  initialNotes: NoteItem[];
  /** First load in progress: show placeholders instead of the "no notes yet" message. */
  isLoading?: boolean;
  onDeleteNote?: (id: string, title: string) => void;
  folders?: string[];
  onMoveNote?: (id: string, folder: string) => void;
  className?: string;
}

export function NoteList({ initialNotes, isLoading = false, onDeleteNote, folders, onMoveNote, className = '' }: NoteListProps) {
  const [filter, setFilter] = useState<NoteFilterOption>('All');
  const [displayCount, setDisplayCount] = useState<number>(6);

  const filteredNotes = initialNotes.filter((note) => {
    if (filter === 'All') return true;
    if (filter === 'Arabic') return note.lang.toLowerCase().includes('arabic') && !note.lang.includes('+');
    if (filter === 'English') return note.lang.toLowerCase().includes('english') && !note.lang.includes('+');
    if (filter === 'Mixed') return note.lang.includes('+') || note.lang.toLowerCase().includes('mixed');
    if (filter === 'Needs attention') return note.s === 'proc' || note.s === 'fail';
    return true;
  });

  const visibleNotes = filteredNotes.slice(0, displayCount);

  return (
    <section className={`flex-1 basis-130 min-w-0 flex flex-col gap-3.5 h-full ${className}`}>
      {/* Header and Filter pills */}
      <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
        <h2 className="m-0 font-display font-semibold text-title">
          Recent notes
        </h2>
        <NoteFilters selected={filter} onChange={setFilter} />
      </div>

      {/* Note Cards List */}
      {isLoading && initialNotes.length === 0 ? (
        <div className="flex flex-col gap-3.5" aria-busy="true" aria-label="Loading notes">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-21 rounded-card bg-surface border border-line animate-pulse" />
          ))}
        </div>
      ) : visibleNotes.length === 0 ? (
        <div className="flex-1 min-h-[380px] p-8 px-6 rounded-card-lg bg-surface border border-line flex flex-col items-center justify-center text-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-surface-2 text-accent flex items-center justify-center mb-1">
            <Icon name="notes" size={26} strokeWidth={1.8} />
          </div>
          <div className="flex flex-col gap-1 max-w-sm">
            <p className="m-0 text-title-sm font-semibold text-ink">No voice notes recorded yet</p>
            <p className="m-0 text-caption text-muted leading-relaxed">
              Record a new voice note or upload an audio file above to automatically transcribe and extract tasks.
            </p>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3.5">
          {visibleNotes.map((note, index) => (
            <NoteCard
              key={note.id}
              note={note}
              index={index}
              onDelete={onDeleteNote}
              folders={folders}
              onMove={onMoveNote}
            />
          ))}
        </div>
      )}

      {/* Load More Button */}
      {visibleNotes.length < filteredNotes.length && (
        <button
          type="button"
          onClick={() => setDisplayCount((prev) => prev + 6)}
          className="self-center h-10.5 px-5 rounded-xl border border-line bg-transparent text-ink text-body font-medium transition-colors hover:bg-surface-2 cursor-pointer mt-2"
        >
          Load more notes
        </button>
      )}
    </section>
  );
}
