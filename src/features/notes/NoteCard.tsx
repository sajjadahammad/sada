'use client';

import React from 'react';
import Link from 'next/link';
import { NoteItem } from '@/types/note';
import { Icon } from '@/components/icons/Icon';
import { NOTE_DRAG_TYPE } from './FolderList';

export interface NoteCardProps {
  note: NoteItem;
  index?: number;
  onDelete?: (id: string, title: string) => void;
  /** Folder names to offer in the "move to" control; omit to hide it. */
  folders?: string[];
  onMove?: (id: string, folder: string) => void;
  className?: string;
}

export function NoteCard({
  note,
  index = 0,
  onDelete,
  folders = [],
  onMove,
  className = '',
}: NoteCardProps) {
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
    <div
      draggable={!!onMove}
      onDragStart={(e) => {
        e.dataTransfer.setData(NOTE_DRAG_TYPE, note.id);
        e.dataTransfer.effectAllowed = 'move';
      }}
      className={`group relative flex flex-wrap sm:flex-nowrap items-center gap-x-4 gap-y-2.5 p-3.5 px-4.5 rounded-card bg-surface border border-line text-ink animate-fade-up hover:border-muted/60 transition-colors ${onMove ? 'cursor-grab active:cursor-grabbing' : ''} ${className}`}
      style={{ animationDelay: delaySec }}
    >
      {/* Arch Glyph Avatar */}
      <Link
        href={`/notes/${note.id}`}
        draggable={false}
        className="shrink-0 w-11 h-13 rounded-t-full rounded-b-xl bg-surface-2 text-accent-text flex items-center justify-center font-display text-base font-semibold select-none no-underline"
        aria-hidden="true"
      >
        {note.glyph}
      </Link>

      {/* Main Info */}
      <Link
        href={`/notes/${note.id}`}
        draggable={false}
        className="flex-1 min-w-0 flex flex-col gap-1.5 no-underline text-ink"
      >
        <div dir="auto" className="text-base font-medium truncate hover:text-accent-text transition-colors">
          {note.title}
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-caption text-muted">
          <span>{note.folder}</span>
          <span>{note.lang}</span>
          <span className="font-mono">{note.duration}</span>
          <span>{note.when}</span>
        </div>
      </Link>

      {/* Actions & Status */}
      <div className="flex items-center gap-2 w-full sm:w-auto sm:shrink-0 relative z-10">
        <span
          className={`flex items-center gap-1.5 text-micro font-medium py-1 px-3 rounded-full ${currentStatus.bg} ${currentStatus.fg}`}
        >
          {currentStatus.isLive && (
            <span
              className="w-1.5 h-1.5 rounded-full bg-current animate-pulse-slow"
              aria-hidden="true"
            />
          )}
          {note.status}
        </span>

        {onMove && folders.length > 0 && (
          <select
            aria-label={`Move "${note.title}" to a folder`}
            title="Move to folder"
            value={folders.includes(note.folder) ? note.folder : ''}
            onChange={(e) => e.target.value && onMove(note.id, e.target.value)}
            onClick={(e) => e.stopPropagation()}
            className="h-8 min-w-0 flex-1 sm:flex-none max-w-none sm:max-w-32 rounded-lg border border-line bg-surface-2 text-ink text-micro px-2 cursor-pointer opacity-70 group-hover:opacity-100 focus:opacity-100 focus:outline-none focus:border-accent"
          >
            {!folders.includes(note.folder) && <option value="">Move to…</option>}
            {folders.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        )}

        {onDelete && (
          <button
            type="button"
            title={`Delete "${note.title}"`}
            aria-label={`Delete note "${note.title}"`}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onDelete(note.id, note.title);
            }}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-muted hover:text-red hover:bg-red-soft/40 transition-colors cursor-pointer border-0 bg-transparent opacity-70 group-hover:opacity-100 relative z-20"
          >
            <Icon name="delete" size={16} />
          </button>
        )}
      </div>
    </div>
  );
}
