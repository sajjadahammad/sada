import React from 'react';

export interface KhatamStarProps {
  size?: number;
  className?: string;
  spinning?: boolean;
  strokeWidth?: number;
}

export function KhatamStar({
  size = 20,
  className = '',
  spinning = false,
  strokeWidth = 2,
}: KhatamStarProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={`${spinning ? 'animate-spin-slow' : ''} ${className}`}
    >
      <g fill="none" stroke="currentColor" strokeWidth={strokeWidth}>
        <rect x="9" y="9" width="14" height="14" />
        <rect x="9" y="9" width="14" height="14" transform="rotate(45 16 16)" />
      </g>
    </svg>
  );
}
