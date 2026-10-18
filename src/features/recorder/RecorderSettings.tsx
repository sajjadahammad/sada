'use client';

import React from 'react';
import { Icon } from '@/components/icons/Icon';

export interface RecorderSettingsProps {
  codeSwitch: boolean;
  diacritics: boolean;
  onCodeSwitchChange: (val: boolean) => void;
  onDiacriticsChange: (val: boolean) => void;
  className?: string;
}

export function RecorderSettings({
  codeSwitch,
  diacritics,
  onCodeSwitchChange,
  onDiacriticsChange,
  className = '',
}: RecorderSettingsProps) {
  return (
    <section
      aria-label="Recorder settings"
      className={`rounded-2xl bg-surface border border-line p-1.5 px-4 flex flex-col ${className}`}
    >
      {/* Language Selector Row */}
      <div className="flex items-center justify-between min-h-13 border-b border-line">
        <span className="text-caption font-medium">Language</span>
        <button
          type="button"
          className="flex items-center gap-1.5 h-9 px-1 ps-3 rounded-lg border-0 bg-transparent text-accent-text font-medium text-caption cursor-pointer hover:opacity-85 transition-opacity"
        >
          <span>Auto-detect</span>
          <Icon name="forward" size={16} strokeWidth={2} />
        </button>
      </div>

      {/* Code Switching Toggle */}
      <div className="flex items-center justify-between gap-3 min-h-14.5 border-b border-line py-2">
        <div className="flex flex-col gap-0.5">
          <span className="text-caption font-medium">Arabic + English mixing</span>
          <span className="text-micro text-muted">
            Keeps English words inside Arabic speech
          </span>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={codeSwitch}
          aria-label="Arabic + English mixing"
          onClick={() => onCodeSwitchChange(!codeSwitch)}
          className={`shrink-0 w-12.5 h-7.5 rounded-full p-0.75 transition-colors cursor-pointer flex items-center ${
            codeSwitch ? 'bg-accent justify-end' : 'bg-line justify-start'
          }`}
        >
          <span
            className={`w-6 h-6 rounded-full transition-transform ${
              codeSwitch ? 'bg-accent-ink' : 'bg-knob-off'
            }`}
          />
        </button>
      </div>

      {/* Arabic Diacritics (Tashkeel) Toggle */}
      <div className="flex items-center justify-between gap-3 min-h-14.5 py-2">
        <div className="flex flex-col gap-0.5">
          <span className="text-caption font-medium">Arabic diacritics</span>
          <span className="text-micro text-muted">
            Adds tashkeel to the transcript
          </span>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={diacritics}
          aria-label="Arabic diacritics"
          onClick={() => onDiacriticsChange(!diacritics)}
          className={`shrink-0 w-12.5 h-7.5 rounded-full p-0.75 transition-colors cursor-pointer flex items-center ${
            diacritics ? 'bg-accent justify-end' : 'bg-line justify-start'
          }`}
        >
          <span
            className={`w-6 h-6 rounded-full transition-transform ${
              diacritics ? 'bg-accent-ink' : 'bg-knob-off'
            }`}
          />
        </button>
      </div>
    </section>
  );
}
