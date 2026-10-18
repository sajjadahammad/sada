import React from 'react';

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  'aria-label': string;
  icon: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'ghost' | 'secondary' | 'accent' | 'hero';
  className?: string;
}

export function IconButton({
  'aria-label': ariaLabel,
  icon,
  size = 'md',
  variant = 'ghost',
  className = '',
  disabled,
  ...props
}: IconButtonProps) {
  const baseClasses =
    'inline-flex items-center justify-center rounded-input transition-all cursor-pointer focus:outline-none disabled:opacity-40 disabled:cursor-not-allowed';

  const sizeClasses = {
    sm: 'w-7 h-7 p-1 text-caption',
    md: 'w-9 h-9 p-2 text-body',
    lg: 'w-11 h-11 p-2.5',
    xl: 'w-14 h-14 p-3.5',
  };

  const variantClasses = {
    ghost: 'bg-transparent text-ink hover:bg-surface-2 active:scale-95',
    secondary: 'bg-surface text-ink border border-line hover:bg-surface-2 active:scale-95',
    accent: 'bg-accent text-accent-ink hover:opacity-95 shadow-md active:scale-95',
    hero: 'bg-hero-accent text-hero-bg hover:opacity-95 shadow-md active:scale-95',
  };

  return (
    <button
      aria-label={ariaLabel}
      className={`${baseClasses} ${sizeClasses[size]} ${variantClasses[variant]} ${className}`}
      disabled={disabled}
      {...props}
    >
      {icon}
    </button>
  );
}
