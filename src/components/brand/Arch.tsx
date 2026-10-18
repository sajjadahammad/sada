import React from 'react';

export interface ArchProps extends React.HTMLAttributes<HTMLDivElement> {
  children?: React.ReactNode;
  bottomRadius?: 'sm' | 'md' | 'lg' | 'xl' | 'card' | 'none';
  className?: string;
}

export function Arch({
  children,
  bottomRadius = 'xl',
  className = '',
  ...props
}: ArchProps) {
  const bottomRadiusMap = {
    none: 'rounded-b-none',
    sm: 'rounded-b-sm',
    md: 'rounded-b-md',
    lg: 'rounded-b-lg',
    xl: 'rounded-b-xl',
    card: 'rounded-b-card',
  };

  return (
    <div
      className={`rounded-t-full ${bottomRadiusMap[bottomRadius]} overflow-hidden ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
