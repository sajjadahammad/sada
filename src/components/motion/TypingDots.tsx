import React from 'react';

export interface TypingDotsProps {
  className?: string;
}

export function TypingDots({ className = '' }: TypingDotsProps) {
  return (
    <div className={`flex items-center gap-1 py-1 ${className}`} aria-label="Thinking">
      <span
        className="w-1.5 h-1.5 rounded-full bg-current animate-dot"
        style={{ animationDelay: '0s' }}
      />
      <span
        className="w-1.5 h-1.5 rounded-full bg-current animate-dot"
        style={{ animationDelay: '0.2s' }}
      />
      <span
        className="w-1.5 h-1.5 rounded-full bg-current animate-dot"
        style={{ animationDelay: '0.4s' }}
      />
    </div>
  );
}
