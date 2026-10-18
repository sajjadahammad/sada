import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  variant?: 'surface' | 'surface-2' | 'hero';
  radius?: 'card' | 'card-lg' | 'hero';
  className?: string;
}

export function Card({
  children,
  variant = 'surface',
  radius = 'card',
  className = '',
  ...props
}: CardProps) {
  const variantClasses = {
    surface: 'bg-surface text-ink border border-line',
    'surface-2': 'bg-surface-2 text-ink border border-line',
    hero: 'bg-hero-bg text-hero-ink border border-hero-line',
  };

  const radiusClasses = {
    card: 'rounded-card',
    'card-lg': 'rounded-card-lg',
    hero: 'rounded-hero',
  };

  return (
    <div
      className={`${variantClasses[variant]} ${radiusClasses[radius]} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
