'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Icon } from '@/components/icons/Icon';
import { KhatamStar } from '@/components/brand/KhatamStar';

export interface PromptDialogProps {
  isOpen: boolean;
  title: string;
  description?: string;
  placeholder?: string;
  defaultValue?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  onConfirm: (value: string) => void;
  onCancel: () => void;
}

export function PromptDialog({
  isOpen,
  title,
  description,
  placeholder = '',
  defaultValue = '',
  confirmLabel = 'Save',
  cancelLabel = 'Cancel',
  loading = false,
  onConfirm,
  onCancel,
}: PromptDialogProps) {
  const [value, setValue] = useState(defaultValue);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setValue(defaultValue);
      setTimeout(() => inputRef.current?.focus(), 50);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
  }, [isOpen, defaultValue]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!value.trim() || loading) return;
    onConfirm(value.trim());
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onCancel();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="relative w-full max-w-md p-6 rounded-2xl bg-surface border border-line shadow-2xl flex flex-col gap-4 animate-scale-up"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-accent-soft text-accent-text flex items-center justify-center shrink-0">
            <Icon name="plus" size={18} strokeWidth={2} />
          </div>
          <h3 className="m-0 font-display font-semibold text-headline text-ink">
            {title}
          </h3>
        </div>

        {description && (
          <p className="m-0 text-caption text-muted leading-relaxed">
            {description}
          </p>
        )}

        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={placeholder}
          required
          className="h-12 px-4 rounded-xl border border-line bg-surface-2 text-ink text-body focus:border-accent outline-none transition-colors"
        />

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="h-10.5 px-4 rounded-xl border border-line bg-transparent text-ink text-caption font-medium hover:bg-surface-2 transition-colors cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="submit"
            disabled={loading || !value.trim()}
            className="h-10.5 px-5 rounded-xl border-0 bg-accent text-accent-ink text-caption font-semibold flex items-center gap-2 cursor-pointer transition-opacity shadow-xs disabled:opacity-50"
          >
            {loading && (
              <span className="animate-spin-slow">
                <KhatamStar size={16} strokeWidth={2.2} />
              </span>
            )}
            <span>{confirmLabel}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
