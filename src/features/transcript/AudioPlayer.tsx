'use client';

import React, { useState, useMemo } from 'react';
import { getWaveformBarHeights } from '@/mocks/segments';
import { formatTime } from '@/lib/format-time';

export interface AudioPlayerProps {
  totalSeconds?: number;
  initialSeconds?: number;
  onSeek?: (seconds: number) => void;
  className?: string;
}

export function AudioPlayer({
  totalSeconds = 272, // 4:32
  initialSeconds = 72, // 1:12
  onSeek,
  className = '',
}: AudioPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSeconds, setCurrentSeconds] = useState(initialSeconds);
  const [speed, setSpeed] = useState<'1×' | '1.25×' | '1.5×' | '2×'>('1×');

  const barHeights = useMemo(() => getWaveformBarHeights(), []);
  const playedIndex = Math.round((currentSeconds / totalSeconds) * 72);

  const togglePlay = () => {
    setIsPlaying((prev) => !prev);
  };

  const handleBarClick = (index: number) => {
    const nextSeconds = Math.round((index / 72) * totalSeconds);
    setCurrentSeconds(nextSeconds);
    if (onSeek) onSeek(nextSeconds);
  };

  const cycleSpeed = () => {
    const speeds: Array<'1×' | '1.25×' | '1.5×' | '2×'> = ['1×', '1.25×', '1.5×', '2×'];
    const nextIndex = (speeds.indexOf(speed) + 1) % speeds.length;
    setSpeed(speeds[nextIndex]);
  };

  return (
    <section
      aria-label="Audio player"
      className={`relative overflow-hidden p-5 px-6 rounded-card-lg bg-surface border border-line flex flex-wrap items-center gap-5 ${className}`}
    >
      {/* Arch Play Button */}
      <button
        type="button"
        onClick={togglePlay}
        aria-label={isPlaying ? 'Pause' : 'Play'}
        className="relative shrink-0 w-14 h-16 rounded-t-full rounded-b-xl border-0 bg-accent text-accent-ink flex items-center justify-center cursor-pointer transition-transform active:scale-95"
      >
        {isPlaying ? (
          <div className="flex gap-1 items-center justify-center">
            <span className="w-1.5 h-5 bg-current rounded-xs" />
            <span className="w-1.5 h-5 bg-current rounded-xs" />
          </div>
        ) : (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M8 5v14l11-7z" />
          </svg>
        )}

        {/* Ring pulse animation */}
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-t-full rounded-b-xl border-2 border-accent animate-ring pointer-events-none"
        />
      </button>

      {/* Waveform and Timestamps */}
      <div className="flex-1 basis-80 min-w-0 flex flex-col gap-2">
        <div
          className="flex items-center gap-0.75 h-12 overflow-hidden select-none"
          aria-hidden="true"
        >
          {barHeights.map((h, i) => {
            const isPlayed = i < playedIndex;
            const isNear = i >= playedIndex - 6 && i <= playedIndex;
            return (
              <button
                key={i}
                type="button"
                onClick={() => handleBarClick(i)}
                className="flex-1 min-w-0.75 max-w-1.25 h-full flex items-center justify-center group focus:outline-none cursor-pointer"
                aria-label={`Seek to bar ${i}`}
              >
                <span
                  className={`w-full rounded-xs origin-center transition-colors ${
                    isPlayed ? 'bg-accent' : 'bg-wave'
                  } ${isNear ? 'animate-breathe' : ''}`}
                  style={{
                    height: `${h}px`,
                    animationDelay: isNear ? `${(-(i * 0.11)).toFixed(2)}s` : undefined,
                  }}
                />
              </button>
            );
          })}
        </div>

        {/* Tabular Timestamps */}
        <div className="flex justify-between text-micro text-muted font-mono tabular-nums">
          <span>{formatTime(currentSeconds)}</span>
          <span>{formatTime(totalSeconds)}</span>
        </div>
      </div>

      {/* Speed Switcher */}
      <button
        type="button"
        onClick={cycleSpeed}
        className="h-9 px-3 rounded-lg border border-line bg-transparent text-ink text-caption cursor-pointer hover:bg-surface-2 transition-colors font-mono"
      >
        {speed}
      </button>
    </section>
  );
}
