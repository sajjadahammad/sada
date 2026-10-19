'use client';

import React, { useEffect } from 'react';
import { Icon } from '@/components/icons/Icon';
import { KhatamStar } from '@/components/brand/KhatamStar';

export interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary';
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  isOpen,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && !loading) {
        onCancel();
      }
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, loading, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dialog-title"
      aria-describedby="dialog-description"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onCancel();
      }}
    >
      <div className="relative w-full max-w-md p-6 rounded-2xl bg-surface border border-line shadow-2xl flex flex-col gap-5 animate-scale-up">
        {/* Icon Header */}
        <div className="flex items-center gap-3.5">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
              variant === 'danger'
                ? 'bg-red-soft text-red'
                : 'bg-accent-soft text-accent-text'
            }`}
          >
            <Icon
              name={variant === 'danger' ? 'delete' : 'check'}
              size={20}
              strokeWidth={2}
            />
          </div>
          <div className="flex flex-col gap-0.5 min-w-0">
            <h3
              id="dialog-title"
              className="m-0 font-display font-semibold text-headline text-ink truncate"
            >
              {title}
            </h3>
          </div>
        </div>

        {/* Description */}
        <p
          id="dialog-description"
          className="m-0 text-caption text-muted leading-relaxed"
        >
          {description}
        </p>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="h-10.5 px-4 rounded-xl border border-line bg-transparent text-ink text-caption font-medium hover:bg-surface-2 transition-colors cursor-pointer disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`h-10.5 px-5 rounded-xl border-0 text-caption font-semibold flex items-center gap-2 cursor-pointer transition-opacity shadow-xs disabled:opacity-60 ${
              variant === 'danger'
                ? 'bg-red text-white hover:opacity-90'
                : 'bg-accent text-accent-ink hover:opacity-90'
            }`}
          >
            {loading && (
              <span className="animate-spin-slow">
                <KhatamStar size={16} strokeWidth={2.2} />
              </span>
            )}
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
