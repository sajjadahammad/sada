'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { GirihPattern } from '@/components/brand/GirihPattern';
import { Waveform } from '@/components/motion/Waveform';
import { Icon } from '@/components/icons/Icon';
import { RecordButton } from './RecordButton';
import { LiveTimer } from './LiveTimer';
import { RecorderSettings } from './RecorderSettings';

export interface RecorderScreenProps {
  initialSeconds?: number;
  className?: string;
}

export function RecorderScreen({
  initialSeconds = 134, // 02:14
  className = '',
}: RecorderScreenProps) {
  const [isRecording, setIsRecording] = useState(true);
  const [seconds, setSeconds] = useState(initialSeconds);
  const [codeSwitch, setCodeSwitch] = useState(true);
  const [diacritics, setDiacritics] = useState(false);

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isRecording && seconds < 900) {
      interval = setInterval(() => {
        setSeconds((prev) => prev + 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRecording, seconds]);

  const toggleRecording = () => {
    setIsRecording((prev) => !prev);
  };

  const handleDiscard = () => {
    setSeconds(0);
    setIsRecording(false);
  };

  return (
    <div
      data-sada="1"
      className={`w-full min-h-screen bg-bg text-ink font-ui flex items-center justify-center p-0 sm:py-6 ${className}`}
    >
      <div className="w-97.5 max-w-full min-h-211 box-border overflow-hidden p-5 pb-6 bg-bg text-ink flex flex-col gap-4.5">
        {/* Header Bar */}
        <div className="flex items-center justify-between">
          <Link
            href="/notes"
            aria-label="Close"
            className="w-11 h-11 rounded-input border border-line bg-surface text-ink flex items-center justify-center hover:bg-surface-2 transition-colors focus:outline-none"
          >
            <Icon name="close" size={18} strokeWidth={2} />
          </Link>

          <h1 className="m-0 font-display font-semibold text-title-sm">
            New note
          </h1>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              aria-label="Upload a file instead"
              className="w-11 h-11 rounded-input border border-line bg-surface text-ink flex items-center justify-center hover:bg-surface-2 transition-colors cursor-pointer"
            >
              <Icon name="upload" size={18} strokeWidth={2} />
            </button>
          </div>
        </div>

        {/* Center Hero Arch Card */}
        <div className="relative self-center w-77.5 h-82.5 shrink-0 box-border overflow-hidden rounded-t-full rounded-b-hero bg-hero-bg text-hero-ink flex flex-col items-center justify-end pb-8.5 gap-3.5">
          {/* Drifting Girih Pattern Background */}
          <GirihPattern tile="rec" drift strokeColor="var(--hero-pattern)" />

          {/* Decorative Inner Arch Border */}
          <div
            className="absolute top-4.5 inset-x-4.5 h-40 rounded-t-full border border-hero-line border-b-0 pointer-events-none"
            aria-hidden="true"
          />

          {/* Arabic Callout */}
          <div
            lang="ar"
            className="relative font-accent text-3xl text-hero-accent select-none"
          >
            تكلّم
          </div>

          {/* Recording Badge */}
          <div className="relative flex items-center gap-2 text-caption">
            <span
              className={`w-2.25 h-2.25 rounded-full bg-rec ${
                isRecording ? 'animate-pulse-slow' : ''
              }`}
            />
            <span>{isRecording ? 'Recording' : 'Paused'}</span>
          </div>

          {/* Live Timer Display */}
          <LiveTimer seconds={seconds} />

          {/* Waveform Visualization */}
          <div className="relative flex items-center gap-0.75 h-11" aria-hidden="true">
            <Waveform variant="recorder" isBreathing={isRecording} />
          </div>
        </div>

        {/* Action Controls Row */}
        <div className="flex items-center justify-center gap-7">
          <button
            type="button"
            onClick={handleDiscard}
            aria-label="Discard recording"
            className="w-14 h-14 rounded-full border border-line bg-surface text-red flex items-center justify-center cursor-pointer hover:bg-red-soft/30 transition-colors"
          >
            <Icon name="delete" size={20} strokeWidth={1.8} />
          </button>

          <RecordButton
            isRecording={isRecording}
            onToggle={toggleRecording}
          />

          <button
            type="button"
            aria-label="Preview recording"
            className="w-14 h-14 rounded-full border border-line bg-surface text-ink flex items-center justify-center cursor-pointer hover:bg-surface-2 transition-colors"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
          </button>
        </div>

        {/* Audio Transcription Settings */}
        <RecorderSettings
          codeSwitch={codeSwitch}
          diacritics={diacritics}
          onCodeSwitchChange={setCodeSwitch}
          onDiacriticsChange={setDiacritics}
        />

        {/* Bottom Disclaimer */}
        <div className="mt-auto text-center text-micro leading-normal text-muted">
          Audio is sent to IFM for transcription. You review the text before anything is saved as work.
        </div>
      </div>
    </div>
  );
}
