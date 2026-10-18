import React from 'react';

export interface FadeUpProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  index?: number;
  offset?: number;
  step?: number;
  delay?: string;
  className?: string;
}

export function FadeUp({
  children,
  index = 0,
  offset = 0.1,
  step = 0.08,
  delay,
  className = '',
  style,
  ...props
}: FadeUpProps) {
  const computedDelay = delay || `${(index * step + offset).toFixed(2)}s`;

  return (
    <div
      className={`animate-fade-up ${className}`}
      style={{ animationDelay: computedDelay, ...style }}
      {...props}
    >
      {children}
    </div>
  );
}
