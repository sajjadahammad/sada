import React from 'react';
import { Icon } from '@/components/icons/Icon';

export interface UserMessageProps {
  message?: string;
  meta?: string;
  className?: string;
}

export function UserMessage({
  message = 'Find what Al Noor asked for this week and prepare tasks that don’t already exist.',
  meta = 'Voice message · 0:09 · reviewed',
  className = '',
}: UserMessageProps) {
  return (
    <div
      className={`self-end max-w-4/5 flex flex-col items-end gap-1.5 animate-fade-up ${className}`}
    >
      <div className="flex items-center gap-1.5 text-micro text-muted">
        <Icon name="record" size={14} strokeWidth={2} />
        <span>{meta}</span>
      </div>

      <div className="p-3.5 px-4.5 rounded-t-2xl rounded-bl-2xl rounded-br-xs bg-accent text-accent-ink text-body leading-relaxed">
        {message}
      </div>
    </div>
  );
}
