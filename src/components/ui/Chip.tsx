import React from 'react';

export interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  children: React.ReactNode;
}

export function Chip({
  active = false,
  children,
  className = '',
  ...props
}: ChipProps) {
  return (
    <button
      type="button"
      className={`px-3 py-1.5 rounded-chip text-caption font-medium transition-all cursor-pointer border select-none ${
        active
          ? 'bg-ink text-bg border-ink'
          : 'bg-transparent text-ink border-line hover:border-muted'
      } ${className}`}
      aria-pressed={active}
      {...props}
    >
      {children}
    </button>
  );
}
