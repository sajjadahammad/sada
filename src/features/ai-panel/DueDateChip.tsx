import React from 'react';

export interface DueDateChipProps {
  due: string;
  onConfirm?: () => void;
  className?: string;
}

export function DueDateChip({ due, onConfirm, className = '' }: DueDateChipProps) {
  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      <span
        lang="ar"
        dir="rtl"
        className="py-0.5 px-2 rounded-md bg-gold-soft text-gold font-medium text-micro"
      >
        «{due}»
      </span>
      <button
        type="button"
        onClick={onConfirm}
        className="h-6.5 px-2.5 rounded-md border border-gold bg-transparent text-gold text-micro font-medium hover:bg-gold-soft/30 transition-colors cursor-pointer"
      >
        Confirm date
      </button>
    </div>
  );
}
