import React from 'react';

export interface SegmentOption<T extends string = string> {
  value: T;
  label: string;
}

export interface SegmentedControlProps<T extends string = string> {
  options: Array<SegmentOption<T>>;
  value: T;
  onChange: (value: T) => void;
  className?: string;
  size?: 'sm' | 'md';
}

export function SegmentedControl<T extends string = string>({
  options,
  value,
  onChange,
  className = '',
  size = 'md',
}: SegmentedControlProps<T>) {
  const isSm = size === 'sm';

  return (
    <div
      role="group"
      className={`inline-flex items-center p-1 bg-surface-2 border border-line rounded-input ${className}`}
    >
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            aria-pressed={active}
            className={`rounded-chip font-ui transition-all cursor-pointer text-center select-none ${
              isSm ? 'px-2.5 py-1 text-caption' : 'px-3.5 py-1.5 text-body'
            } ${
              active
                ? 'bg-surface text-ink font-semibold shadow-xs'
                : 'bg-transparent text-muted hover:text-ink font-normal'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
