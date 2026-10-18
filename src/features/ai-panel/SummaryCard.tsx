import React from 'react';
import { GirihPattern } from '@/components/brand/GirihPattern';

export interface SummaryCardProps {
  summary?: string;
  badge?: string;
  isSaving?: boolean;
  isSaved?: boolean;
  onSave?: () => void;
  onEdit?: () => void;
  className?: string;
}

export function SummaryCard({
  summary = 'Al Noor wants the hero section reworked and the logo made clearer on the dark background, with the new version sent before Thursday. Pricing should move to three tiers: Basic, Studio and Agency. Invoice to be emailed once the homepage is finished.',
  badge = 'Draft · transcript rev. 2',
  isSaving = false,
  isSaved = false,
  onSave,
  onEdit,
  className = '',
}: SummaryCardProps) {
  return (
    <section
      className={`relative overflow-hidden p-5.5 rounded-card-lg bg-hero-bg text-hero-ink flex flex-col gap-3 animate-fade-up ${className}`}
      style={{ animationDelay: '0.15s' }}
    >
      {/* Decorative SVG Pattern on right side */}
      <div className="absolute inset-y-0 end-0 w-2/5 pointer-events-none select-none opacity-40">
        <GirihPattern tile="note" strokeColor="var(--hero-pattern)" />
      </div>

      {/* Header */}
      <div className="relative flex items-center justify-between gap-2">
        <h2 className="m-0 font-display font-semibold text-headline">
          Summary
        </h2>
        <span className="text-micro px-2.5 py-0.5 rounded-full border border-hero-line font-medium opacity-90">
          {badge}
        </span>
      </div>

      {/* Summary Body */}
      <p className="relative m-0 text-caption leading-relaxed opacity-90">
        {summary}
      </p>

      {/* Action Buttons */}
      <div className="relative flex gap-2 mt-1">
        <button
          type="button"
          onClick={onSave}
          disabled={isSaving}
          className="h-10 px-4 rounded-xl border-0 bg-hero-ink text-hero-bg text-caption font-semibold hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-60"
        >
          {isSaving ? 'Saving…' : isSaved ? 'Saved ✓' : 'Save summary'}
        </button>
        <button
          type="button"
          onClick={onEdit}
          className="h-10 px-4 rounded-xl border border-hero-line bg-transparent text-hero-ink text-caption font-medium hover:bg-surface/10 transition-colors cursor-pointer"
        >
          Edit
        </button>
      </div>
    </section>
  );
}
