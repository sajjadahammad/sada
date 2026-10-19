'use client';

import React, { useEffect } from 'react';

export interface ConversationDrawerProps {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

/** Slide-in conversation list for screens too narrow to show it beside the chat (below the lg breakpoint). */
export function ConversationDrawer({ open, onClose, children }: ConversationDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden'; // don't scroll the page behind the drawer
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div role="dialog" aria-modal="true" aria-label="Conversations" className="lg:hidden fixed inset-0 z-50 flex animate-fade-up">
      <div className="w-70 max-w-[85%] h-full bg-surface shadow-2xl overflow-y-auto flex">{children}</div>
      <button type="button" aria-label="Close conversations" onClick={onClose} className="flex-1 border-0 bg-black/40 cursor-pointer" />
    </div>
  );
}
