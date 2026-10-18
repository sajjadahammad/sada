import React from 'react';
import Link from 'next/link';
import { Icon } from '@/components/icons/Icon';

export interface NoteHeaderProps {
  folder?: string;
  title?: string;
  status?: string;
  lang?: string;
  duration?: string;
  tags?: string[];
  recordedAt?: string;
  onExport?: () => void;
  onDelete?: () => void;
  className?: string;
}

export function NoteHeader({
  folder = 'Clients · Al Noor',
  title = 'Landing page redesign, Al Noor Studio',
  status = 'Transcribed',
  lang = 'Arabic (Gulf) + English',
  duration = '4:32',
  tags = ['# website', '# urgent'],
  recordedAt = 'Recorded 18 Oct 2026, 11:20',
  onExport,
  onDelete,
  className = '',
}: NoteHeaderProps) {
  return (
    <div className={`flex flex-col gap-5 ${className}`}>
      {/* Folder Backlink */}
      <Link
        href="/notes"
        className="flex items-center gap-1.5 text-caption text-muted hover:text-ink transition-colors no-underline"
      >
        <Icon name="back" size={16} strokeWidth={2} />
        <span>{folder}</span>
      </Link>

      {/* Main Title & Action Buttons */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-3 min-w-0 flex-1">
          <h1 className="m-0 font-display font-semibold text-title-lg leading-tight">
            {title}
          </h1>

          {/* Metadata badges */}
          <div className="flex flex-wrap items-center gap-2 text-caption">
            <span className="py-1 px-3 rounded-full bg-accent-soft text-accent-text font-medium">
              {status}
            </span>
            <span className="py-1 px-3 rounded-full border border-line text-ink">
              {lang}
            </span>
            <span className="py-1 px-3 rounded-full border border-line text-ink font-mono">
              {duration}
            </span>
            {tags.map((tag) => (
              <span
                key={tag}
                className="py-1 px-3 rounded-full border border-line text-ink"
              >
                {tag}
              </span>
            ))}
            <span className="text-muted ps-1">{recordedAt}</span>
          </div>
        </div>

        {/* Header Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onExport}
            className="flex items-center gap-2 h-11 px-4 rounded-xl border border-line bg-surface text-ink text-body font-medium hover:bg-surface-2 transition-colors cursor-pointer"
          >
            <Icon name="upload" size={18} className="rotate-180" />
            <span>Export</span>
          </button>

          <button
            type="button"
            onClick={onDelete}
            aria-label="Delete note"
            className="w-11 h-11 rounded-xl border border-line bg-surface text-red hover:bg-red-soft/40 transition-colors flex items-center justify-center cursor-pointer"
          >
            <Icon name="delete" size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
