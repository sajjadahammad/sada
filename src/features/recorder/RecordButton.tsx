'use client';

import React from 'react';
import { Icon } from '@/components/icons/Icon';

export interface RecordButtonProps {
  isRecording: boolean;
  onToggle: () => void;
  className?: string;
}

export function RecordButton({
  isRecording,
  onToggle,
  className = '',
}: RecordButtonProps) {
  return (
    <div className={`relative w-21 h-21 flex items-center justify-center ${className}`}>
      {/* Double Expanding Ring Pulses when recording */}
      {isRecording && (
        <>
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-2 border-accent animate-ring pointer-events-none"
          />
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-2 border-accent animate-ring pointer-events-none"
            style={{ animationDelay: '1s' }}
          />
        </>
      )}

      {/* Main Action Button */}
      <button
        type="button"
        onClick={onToggle}
        aria-label={isRecording ? 'Stop recording' : 'Resume recording'}
        className="relative w-21 h-21 rounded-full border-6 border-accent-soft bg-accent text-accent-ink flex items-center justify-center cursor-pointer transition-transform active:scale-95 shadow-md"
      >
        {isRecording ? (
          <span className="w-6 h-6 rounded-md bg-accent-ink" />
        ) : (
          <Icon name="mic" size={28} strokeWidth={2} />
        )}
      </button>
    </div>
  );
}
