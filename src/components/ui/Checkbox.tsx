import React from 'react';
import { Icon } from '@/components/icons/Icon';

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: React.ReactNode;
  className?: string;
  disabled?: boolean;
}

export function Checkbox({
  checked,
  onChange,
  label,
  className = '',
  disabled = false,
}: CheckboxProps) {
  return (
    <label
      className={`inline-flex items-start gap-2.5 cursor-pointer select-none ${
        disabled ? 'opacity-50 cursor-not-allowed' : ''
      } ${className}`}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`w-5 h-5 rounded-chip border transition-all flex items-center justify-center shrink-0 cursor-pointer mt-0.5 ${
          checked
            ? 'bg-accent border-accent text-accent-ink'
            : 'bg-surface border-line hover:border-muted text-transparent'
        }`}
      >
        {checked && <Icon name="check" size={12} strokeWidth={3} />}
      </button>
      {label && <span className="text-body text-ink leading-snug">{label}</span>}
    </label>
  );
}
