import React from 'react';
import { NoteStatus } from '@/types/note';
import { PulseDot } from '@/components/motion/PulseDot';

export interface StatusBadgeProps {
  status: NoteStatus;
  label?: string;
  className?: string;
}

export function StatusBadge({ status, label, className = '' }: StatusBadgeProps) {
  const configs: Record<NoteStatus, { bg: string; fg: string; defaultLabel: string; live?: boolean }> = {
    done: {
      bg: 'bg-accent-soft',
      fg: 'text-accent-text',
      defaultLabel: 'Transcribed',
    },
    proc: {
      bg: 'bg-gold-soft',
      fg: 'text-gold',
      defaultLabel: 'Transcribing…',
      live: true,
    },
    fail: {
      bg: 'bg-red-soft',
      fg: 'text-red',
      defaultLabel: 'Failed · Retry',
    },
    none: {
      bg: 'bg-surface-2',
      fg: 'text-muted',
      defaultLabel: 'No speech detected',
    },
  };

  const cfg = configs[status] || configs.none;
  const displayLabel = label || cfg.defaultLabel;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-chip text-caption font-medium ${cfg.bg} ${cfg.fg} ${className}`}
    >
      {cfg.live && <PulseDot size="sm" />}
      <span>{displayLabel}</span>
    </span>
  );
}
