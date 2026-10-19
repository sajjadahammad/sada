'use client';

import React from 'react';

export function ChatError({ message, onDismiss }: { message: string | null; onDismiss: () => void }) {
  if (!message) return null;
  return (
    <div className="px-6 sm:px-9 pb-3">
      <div
        role="alert"
        className="w-full max-w-215 mx-auto p-3 px-4 rounded-xl bg-red-soft text-red text-caption font-medium flex items-center justify-between gap-3 animate-fade-up"
      >
        <span>{message}</span>
        <button
          type="button"
          onClick={onDismiss}
          className="shrink-0 border-0 bg-transparent text-red text-micro font-semibold cursor-pointer hover:underline"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}
