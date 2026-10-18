import React from 'react';

export type WaveformVariant = 'hero' | 'player' | 'recorder' | 'auth';

export interface WaveformProps {
  variant?: WaveformVariant;
  playedIndex?: number;
  isBreathing?: boolean;
  className?: string;
  onBarClick?: (index: number) => void;
}

export function Waveform({
  variant = 'hero',
  playedIndex = 19,
  isBreathing = true,
  className = '',
  onBarClick,
}: WaveformProps) {
  if (variant === 'hero') {
    const bars = [10, 18, 28, 16, 34, 22, 40, 26, 14, 30, 20, 36, 18, 10];
    return (
      <div className={`flex items-center gap-1 ${className}`}>
        {bars.map((h, i) => (
          <div
            key={i}
            className={`w-0.5 rounded-full bg-hero-accent origin-bottom ${
              isBreathing ? 'animate-breathe' : ''
            }`}
            style={{
              height: `${h}px`,
              animationDelay: `${(-(i * 0.13)).toFixed(2)}s`,
            }}
          />
        ))}
      </div>
    );
  }

  if (variant === 'recorder') {
    const bars: number[] = [];
    for (let i = 0; i < 28; i++) {
      const h = 6 + Math.round(Math.abs(Math.sin(i * 0.83) + 0.5 * Math.cos(i * 0.37)) * 24);
      bars.push(Math.min(h, 42));
    }
    return (
      <div className={`flex items-center justify-center gap-1 ${className}`}>
        {bars.map((h, i) => {
          const isPlayed = i < 21;
          return (
            <div
              key={i}
              className={`w-1 rounded-full origin-bottom ${
                isPlayed ? 'bg-hero-accent' : 'bg-wave-dim'
              } ${isBreathing ? 'animate-breathe' : ''}`}
              style={{
                height: `${h}px`,
                animationDelay: `${(-(i * 0.09)).toFixed(2)}s`,
              }}
            />
          );
        })}
      </div>
    );
  }

  if (variant === 'auth') {
    const bars = [8, 14, 22, 12, 26, 18, 30, 20, 10, 24, 16, 28, 12, 20, 26, 14, 8, 18, 24, 12, 16, 10];
    return (
      <div className={`flex items-center gap-1 ${className}`}>
        {bars.map((h, i) => (
          <div
            key={i}
            className="w-1 rounded-full bg-hero-accent origin-bottom animate-breathe"
            style={{
              height: `${h}px`,
              animationDelay: `${(-(i * 0.1)).toFixed(2)}s`,
            }}
          />
        ))}
      </div>
    );
  }

  // variant === 'player' (72 bars)
  const bars: number[] = [];
  for (let i = 0; i < 72; i++) {
    const h = 8 + Math.round(Math.abs(Math.sin(i * 0.61) * Math.cos(i * 0.17) + 0.35 * Math.sin(i * 1.9)) * 36);
    bars.push(Math.min(h, 46));
  }

  return (
    <div className={`flex items-center gap-0.5 sm:gap-1 h-12 overflow-hidden ${className}`}>
      {bars.map((h, i) => {
        const isPlayed = i < playedIndex;
        const isNear = isBreathing && i >= playedIndex - 6 && i <= playedIndex;
        return (
          <button
            key={i}
            type="button"
            onClick={() => onBarClick && onBarClick(i)}
            className="h-full flex items-center justify-center group focus:outline-none"
            aria-label={`Seek to ${(i / 72 * 100).toFixed(0)}%`}
          >
            <div
              className={`w-0.5 sm:w-1 rounded-full origin-bottom transition-colors ${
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
  );
}
