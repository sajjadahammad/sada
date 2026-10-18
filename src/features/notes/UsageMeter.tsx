import React from 'react';

export interface UsageMeterProps {
  usedMin?: number;
  totalMin?: number;
  className?: string;
}

export function UsageMeter({ usedMin = 12, totalMin = 30, className = '' }: UsageMeterProps) {
  const percent = Math.min(Math.round((usedMin / totalMin) * 100), 100);

  return (
    <div className={`p-4 rounded-2xl bg-surface-2 flex flex-col gap-2.5 ${className}`}>
      <div className="flex justify-between text-caption font-medium">
        <span>Audio today</span>
        <span className="text-muted font-mono">{usedMin} of {totalMin} min</span>
      </div>
      <div className="h-1.5 rounded-full bg-line overflow-hidden">
        <div
          className="h-full rounded-full bg-accent transition-all duration-500"
          style={{ width: `${percent}%` }}
        />
      </div>
      <div className="text-micro text-muted">
        Resets at midnight
      </div>
    </div>
  );
}
