import React from 'react';
import Link from 'next/link';
import { GirihPattern } from '@/components/brand/GirihPattern';
import { Waveform } from '@/components/motion/Waveform';
import { Icon } from '@/components/icons/Icon';

export interface HeroCardProps {
  onUploadClick?: () => void;
  isUploading?: boolean;
  className?: string;
}

export function HeroCard({ onUploadClick, isUploading = false, className = '' }: HeroCardProps) {
  return (
    <section
      className={`relative overflow-hidden rounded-hero bg-hero-bg text-hero-ink p-10 px-11 flex flex-wrap items-center justify-between gap-8 ${className}`}
    >
      {/* Background Drifting Girih Pattern with Mask */}
      <GirihPattern
        tile="main"
        drift
        mask="linear-gradient(to right, transparent 35%, white 100%)"
        strokeColor="var(--hero-pattern)"
      />

      {/* Main Copy Column */}
      <div className="relative flex-1 basis-105 max-w-155 flex flex-col gap-4">
        <div
          lang="ar"
          dir="rtl"
          className="font-accent text-title-sm text-hero-accent text-start"
        >
          تكلّم. نظّم. نفّذ.
        </div>
        <h1 className="m-0 font-display font-semibold text-display tracking-tight">
          Turn client voice notes into organized work.
        </h1>
        <p className="m-0 text-base leading-relaxed opacity-85 max-w-130">
          Record or upload Arabic and English audio. Sada transcribes it, pulls out what the client asked for, and turns it into tasks you approve.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-3 mt-2">
          <Link
            href="/notes/new"
            className="flex items-center gap-2.5 h-12.5 px-5.5 rounded-input bg-hero-ink text-hero-bg text-body font-semibold transition-transform active:scale-98"
          >
            <Icon name="record" size={18} strokeWidth={2} />
            <span>Record a note</span>
          </Link>

          <button
            type="button"
            onClick={onUploadClick}
            className="flex items-center gap-2.5 h-12.5 px-5.5 rounded-input bg-transparent border border-hero-line text-hero-ink text-body font-medium transition-colors hover:bg-surface/10 cursor-pointer"
          >
            <Icon name="upload" size={18} strokeWidth={2} />
            <span>Upload audio</span>
          </button>
        </div>

        <div className="text-caption opacity-70">
          FLAC, MP3, OGG, WAV or WEBM · up to 15 min or 32 MB per file
        </div>
      </div>

      {/* Decorative Arch Window */}
      <div
        className="relative w-57.5 h-67.5 shrink-0 rounded-t-full rounded-b-3xl border border-hero-line bg-hero-window flex flex-col items-center justify-center gap-4.5"
        aria-hidden="true"
      >
        <div
          lang="ar"
          className="font-display text-7xl font-semibold leading-none select-none"
        >
          صدى
        </div>
        <div className="flex items-center gap-1 h-10">
          <Waveform variant="hero" isBreathing />
        </div>
      </div>
    </section>
  );
}
