import React from 'react';
import Link from 'next/link';
import { NoteItem } from '@/types/note';

export interface NoteCardProps {
  note: NoteItem;
  index?: number;
  className?: string;
}

export function NoteCard({ note, index = 0, className = '' }: NoteCardProps) {
  const statusStyles: Record<
    NoteItem['s'],
    { bg: string; fg: string; isLive: boolean }
  > = {
    done: { bg: 'bg-accent-soft', fg: 'text-accent-text', isLive: false },
    proc: { bg: 'bg-gold-soft', fg: 'text-gold', isLive: true },
    fail: { bg: 'bg-red-soft', fg: 'text-red', isLive: false },
    none: { bg: 'bg-surface-2', fg: 'text-muted', isLive: false },
  };

  const currentStatus = statusStyles[note.s] || statusStyles.done;
  const delaySec = note.delay || `${(0.08 * index + 0.1).toFixed(2)}s`;

  return (
    <Link
      href={`/notes/${note.id}`}
      className={`flex items-center gap-4 p-3.5 px-4.5 rounded-card bg-surface border border-line text-ink no-underline animate-fade-up hover:border-muted/60 transition-colors ${className}`}
      style={{ animationDelay: delaySec }}
    >
      {/* Arch Glyph Avatar */}
      <div
        className="shrink-0 w-11 h-13 rounded-t-full rounded-b-xl bg-surface-2 text-accent-text flex items-center justify-center font-display text-base font-semibold select-none"
        aria-hidden="true"
      >
        {note.glyph}
      </div>

      {/* Main Info */}
      <div className="flex-1 min-w-0 flex flex-col gap-1.5">
        <div
          dir="auto"
          className="text-base font-medium truncate"
        >
          {note.title}
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-caption text-muted">
          <span>{note.folder}</span>
          <span>{note.lang}</span>
          <span className="font-mono">{note.duration}</span>
          <span>{note.when}</span>
        </div>
      </div>

      {/* Status Chip */}
      <span
        className={`shrink-0 flex items-center gap-1.5 text-micro font-medium py-1 px-3 rounded-full ${currentStatus.bg} ${currentStatus.fg}`}
      >
        {currentStatus.isLive && (
          <span
            className="w-1.5 h-1.5 rounded-full bg-current animate-pulse-slow"
            aria-hidden="true"
          />
        )}
        {note.status}
      </span>
    </Link>
  );
}
