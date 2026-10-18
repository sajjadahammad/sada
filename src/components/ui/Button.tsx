import React from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'hero' | 'gold' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: React.ReactNode;
  icon?: React.ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  icon,
  disabled,
  ...props
}: ButtonProps) {
  const baseClasses =
    'inline-flex items-center justify-center font-ui font-medium rounded-input transition-all cursor-pointer select-none focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed';

  const sizeClasses = {
    sm: 'text-caption px-3 py-1.5 gap-1.5',
    md: 'text-body px-4 py-2.5 gap-2',
    lg: 'text-body font-semibold px-5 py-3 gap-2.5',
  };

  const variantClasses = {
    primary: 'bg-accent text-accent-ink hover:opacity-95 shadow-sm active:scale-98',
    secondary: 'bg-surface text-ink border border-line hover:bg-surface-2 active:scale-98',
    ghost: 'bg-transparent text-ink hover:bg-surface-2 active:scale-98',
    hero: 'bg-hero-accent text-hero-bg font-semibold hover:opacity-95 shadow-md active:scale-98',
    gold: 'bg-gold-soft text-gold hover:opacity-90 active:scale-98',
    danger: 'bg-red-soft text-red hover:opacity-90 active:scale-98',
  };

  return (
    <button
      className={`${baseClasses} ${sizeClasses[size]} ${variantClasses[variant]} ${className}`}
      disabled={disabled}
      {...props}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      <span>{children}</span>
    </button>
  );
}
