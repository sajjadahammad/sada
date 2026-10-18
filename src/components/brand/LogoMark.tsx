import React from 'react';

export interface LogoMarkProps {
  size?: number;
  className?: string;
  variant?: 'accent' | 'hero';
}

export function LogoMark({ size = 36, className = '', variant = 'accent' }: LogoMarkProps) {
  const isHero = variant === 'hero';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={className}
    >
      <rect
        width="32"
        height="32"
        rx="9"
        className={isHero ? 'fill-hero-accent' : 'fill-accent'}
      />
      <g
        fill="none"
        strokeWidth="1.6"
        className={isHero ? 'stroke-hero-bg' : 'stroke-accent-ink'}
      >
        <rect x="9" y="9" width="14" height="14" />
        <rect x="9" y="9" width="14" height="14" transform="rotate(45 16 16)" />
      </g>
      <path
        d="M13.5 14.5v3M16 13v6M18.5 14.5v3"
        strokeWidth="1.6"
        strokeLinecap="round"
        className={isHero ? 'stroke-hero-bg' : 'stroke-accent-ink'}
      />
    </svg>
  );
}
