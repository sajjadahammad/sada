import React from 'react';

export interface ToggleProps {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  className?: string;
}

export function Toggle({
  label,
  hint,
  checked,
  onChange,
  className = '',
}: ToggleProps) {
  return (
    <div
      onClick={() => onChange(!checked)}
      className={`flex items-center justify-between py-3 cursor-pointer select-none border-b border-line last:border-b-0 ${className}`}
    >
      <div className="flex flex-col pe-4">
        <span className="text-body font-medium text-ink">{label}</span>
        {hint && <span className="text-caption text-muted">{hint}</span>}
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={(e) => {
          e.stopPropagation();
          onChange(!checked);
        }}
        className={`w-11 h-6 rounded-full transition-colors p-0.5 flex items-center cursor-pointer shrink-0 ${
          checked ? 'bg-accent justify-end' : 'bg-line justify-start'
        }`}
      >
        <span
          className={`w-5 h-5 rounded-full transition-transform ${
            checked ? 'bg-accent-ink' : 'bg-knob-off'
          }`}
        />
      </button>
    </div>
  );
}
