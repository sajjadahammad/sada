import React from 'react';

export interface RingPulseProps {
  className?: string;
  double?: boolean;
}

export function RingPulse({ className = '', double = true }: RingPulseProps) {
  return (
    <div className={`absolute inset-0 pointer-events-none ${className}`} aria-hidden="true">
      <div className="absolute inset-0 rounded-full border border-current animate-ring" />
      {double && (
        <div
          className="absolute inset-0 rounded-full border border-current animate-ring"
          style={{ animationDelay: '0.6s' }}
        />
      )}
    </div>
  );
}
