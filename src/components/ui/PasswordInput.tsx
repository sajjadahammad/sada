'use client';

import React, { useState } from 'react';
import { Icon } from '@/components/icons/Icon';

export interface PasswordInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  showLabel?: string;
  hideLabel?: string;
}

export function PasswordInput({
  showLabel = 'Show',
  hideLabel = 'Hide',
  className = '',
  ...props
}: PasswordInputProps) {
  const [show, setShow] = useState(false);

  return (
    <div className="relative flex items-center w-full">
      <input
        type={show ? 'text' : 'password'}
        dir="ltr"
        className={`w-full bg-surface-2 border border-line rounded-input py-2.5 ps-3.5 pe-16 text-body text-ink placeholder:text-muted focus:outline-none focus:border-accent transition-colors font-mono ${className}`}
        {...props}
      />
      <button
        type="button"
        onClick={() => setShow(!show)}
        className="absolute end-2.5 text-caption font-medium text-accent-text hover:opacity-80 px-2 py-1 rounded cursor-pointer"
        aria-label={show ? hideLabel : showLabel}
      >
        {show ? hideLabel : showLabel}
      </button>
    </div>
  );
}
