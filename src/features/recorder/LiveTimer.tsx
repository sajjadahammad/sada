'use client';

import React from 'react';
import { formatTime } from '@/lib/format-time';

export interface LiveTimerProps {
  seconds: number;
  maxSeconds?: number;
  className?: string;
}

export function LiveTimer({
  seconds,
  maxSeconds = 900, // 15 mins
  className = '',
}: LiveTimerProps) {
  const remaining = Math.max(0, maxSeconds - seconds);

  return (
    <div className={`flex flex-col items-center gap-1 select-none ${className}`}>
      <div className="font-mono text-6xl font-light tracking-wide tabular-nums leading-none">
        {formatTime(seconds)}
      </div>
      <div className="text-center text-caption text-muted font-mono tabular-nums">
        {formatTime(remaining)} left · notes can be up to 15 min
      </div>
    </div>
  );
}
