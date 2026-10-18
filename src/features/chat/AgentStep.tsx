import React from 'react';
import { KhatamStar } from '@/components/brand/KhatamStar';
import { Icon } from '@/components/icons/Icon';

export interface AgentStepProps {
  label: string;
  detail?: string;
  running?: boolean;
  done?: boolean;
  waiting?: boolean;
  opacity?: string;
  labelAnim?: string;
  className?: string;
}

export function AgentStep({
  label,
  detail,
  running,
  done,
  waiting,
  opacity = '1',
  labelAnim = 'none',
  className = '',
}: AgentStepProps) {
  return (
    <div
      className={`flex items-center gap-2.5 text-caption transition-opacity ${className}`}
      style={{ opacity }}
    >
      {/* State Indicator */}
      <span className="shrink-0 w-5.5 h-5.5 flex items-center justify-center">
        {running && (
          <span className="animate-spin-slow text-gold">
            <KhatamStar size={20} strokeWidth={2.2} />
          </span>
        )}
        {done && (
          <span className="w-5 h-5 rounded-full flex items-center justify-center bg-accent-soft text-accent-text animate-pop">
            <Icon name="check" size={12} strokeWidth={3} />
          </span>
        )}
        {waiting && (
          <span className="w-2 h-2 rounded-full bg-line" />
        )}
      </span>

      {/* Label */}
      <span
        className={`font-medium ${
          labelAnim === 'animate-pulse-slow' ? 'animate-pulse-slow' : ''
        }`}
      >
        {label}
      </span>

      {/* Done Detail */}
      {done && detail && (
        <span className="text-muted animate-fade-up">
          {detail}
        </span>
      )}
    </div>
  );
}
