import React, { useState } from 'react';
import { NoteItem } from '@/types/note';
import { NoteCard } from './NoteCard';
import { NoteFilters, NoteFilterOption } from './NoteFilters';

export interface NoteListProps {
  initialNotes: NoteItem[];
  className?: string;
}

export function NoteList({ initialNotes, className = '' }: NoteListProps) {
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
    <section className={`flex-1 basis-130 min-w-0 flex flex-col gap-3.5 ${className}`}>
      {/* Header and Filter pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="m-0 font-display font-semibold text-title">
          Recent notes
        </h2>
        <NoteFilters selected={filter} onChange={setFilter} />
      </div>

      {/* Note Cards List */}
      <div className="flex flex-col gap-3.5">
        {visibleNotes.map((note, index) => (
          <NoteCard key={note.id} note={note} index={index} />
        ))}
      </div>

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
      {visibleNotes.length >= filteredNotes.length && filteredNotes.length > 0 && (
        <button
          type="button"
          className="self-center h-10.5 px-5 rounded-xl border border-line bg-transparent text-ink text-body font-medium transition-colors hover:bg-surface-2 cursor-pointer mt-2"
        >
          Load more notes
        </button>
      )}
    </section>
  );
}
