import React from 'react';
import { TranscriptSegment } from '@/types/transcript';

export interface SegmentRowProps {
  segment: TranscriptSegment;
  index: number;
  isActive?: boolean;
  onPlayFrom?: (time: string) => void;
  className?: string;
}

export function SegmentRow({
  segment,
  index,
  isActive = false,
  onPlayFrom,
  className = '',
}: SegmentRowProps) {
  const isArabic = segment.lang === 'ar';
  const delaySec = `${(0.07 * index + 0.1).toFixed(2)}s`;

  return (
    <div
      className={`flex gap-4 items-start p-3.5 px-3 rounded-input transition-colors animate-fade-up ${
        isActive ? 'bg-accent-soft' : 'bg-transparent'
      } ${className}`}
      style={{ animationDelay: delaySec }}
    >
      {/* Time Button with optional pulse */}
      <button
        type="button"
        aria-label={`Play from ${segment.time}`}
        onClick={() => onPlayFrom && onPlayFrom(segment.time)}
        className={`shrink-0 min-w-14 h-7.5 rounded-lg text-micro font-medium font-mono tabular-nums cursor-pointer border transition-colors flex items-center justify-center ${
          isActive
            ? 'bg-accent text-accent-ink border-accent animate-pulse-slow'
            : 'bg-transparent text-ink border-line hover:border-muted'
        }`}
      >
        {segment.time}
      </button>

      {/* Transcript Text */}
      <p
        dir={isArabic ? 'rtl' : 'ltr'}
        lang={segment.lang}
        className={`flex-1 min-w-0 m-0 bidi-plaintext ${
          isArabic ? 'text-body-ar' : 'text-body leading-loose'
        }`}
      >
        {segment.text}
      </p>

      {/* Language Badge */}
      <span className="shrink-0 text-micro tracking-wider px-2 py-0.5 rounded-md bg-surface-2 text-muted font-mono uppercase">
        {isArabic ? 'AR' : 'EN'}
      </span>
    </div>
  );
}
