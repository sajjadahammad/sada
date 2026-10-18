import React from 'react';

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
}

export function Textarea({
  className = '',
  error = false,
  rows = 3,
  ...props
}: TextareaProps) {
  return (
    <textarea
      rows={rows}
      className={`w-full p-3 px-4 rounded-input border bg-surface text-ink text-body placeholder:text-muted outline-none transition-colors resize-none ${
        error
          ? 'border-red focus:border-red'
          : 'border-line focus:border-accent'
      } ${className}`}
      {...props}
    />
  );
}
