import React from 'react';

export interface WordmarkProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function Wordmark({ className = '', size = 'md' }: WordmarkProps) {
  const isLg = size === 'lg';
  const isSm = size === 'sm';

  return (
    <div className={`flex items-baseline gap-2.5 ${className}`}>
      <span
        className={`font-display font-semibold tracking-wide ${
          isLg ? 'text-title-lg' : isSm ? 'text-title-sm' : 'text-title'
        }`}
      >
        Sada
      </span>
      <span
        lang="ar"
        dir="rtl"
        className={`font-display text-muted ${
          isLg ? 'text-title' : isSm ? 'text-body' : 'text-title-sm'
        }`}
      >
        صدى
      </span>
    </div>
  );
}
