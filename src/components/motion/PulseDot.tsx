import React from 'react';

export interface PulseDotProps {
  color?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function PulseDot({ size = 'md', className = '' }: PulseDotProps) {
  const sizeMap = {
    sm: 'w-1.5 h-1.5',
    md: 'w-2 h-2',
    lg: 'w-2.5 h-2.5',
  };

  return (
    <span
      className={`inline-block rounded-full bg-current animate-pulse-slow ${sizeMap[size]} ${className}`}
      aria-hidden="true"
    />
  );
}
