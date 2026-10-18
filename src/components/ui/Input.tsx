import React from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  icon?: React.ReactNode;
  iconPosition?: 'start' | 'end';
}

export function Input({
  icon,
  iconPosition = 'start',
  className = '',
  ...props
}: InputProps) {
  const hasStartIcon = icon && iconPosition === 'start';
  const hasEndIcon = icon && iconPosition === 'end';

  return (
    <div className="relative flex items-center w-full">
      {hasStartIcon && (
        <span className="absolute start-3 text-muted pointer-events-none">
          {icon}
        </span>
      )}
      <input
        className={`w-full bg-surface-2 border border-line rounded-input py-2.5 text-body text-ink placeholder:text-muted focus:outline-none focus:border-accent transition-colors ${
          hasStartIcon ? 'ps-9 pe-3.5' : hasEndIcon ? 'ps-3.5 pe-9' : 'px-3.5'
        } ${className}`}
        {...props}
      />
      {hasEndIcon && (
        <span className="absolute end-3 text-muted">
          {icon}
        </span>
      )}
    </div>
  );
}
