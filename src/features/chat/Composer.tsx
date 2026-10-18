'use client';

import React, { useState } from 'react';
import { Icon } from '@/components/icons/Icon';

export interface ComposerProps {
  onSendMessage?: (text: string) => void;
  onRecordVoice?: () => void;
  className?: string;
}

export function Composer({
  onSendMessage,
  onRecordVoice,
  className = '',
}: ComposerProps) {
  const [text, setText] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    if (onSendMessage) onSendMessage(text);
    setText('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div className={`w-full max-w-215 mx-auto box-border px-6 sm:px-9 pb-7 ${className}`}>
      <form
        onSubmit={handleSubmit}
        className="flex items-end gap-2.5 p-2.5 ps-4.5 rounded-card-lg bg-surface border border-line focus-within:border-accent transition-colors"
      >
        <label className="flex-1 min-w-0 flex">
          <span className="sr-only">Message</span>
          <textarea
            rows={2}
            dir="auto"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about your notes… اسأل عن ملاحظاتك"
            className="flex-1 min-w-0 border-0 resize-none bg-transparent text-body leading-normal text-ink outline-none py-2 placeholder:text-muted"
          />
        </label>

        <button
          type="button"
          onClick={onRecordVoice}
          aria-label="Record a voice message"
          className="w-11.5 h-11.5 rounded-input border border-line bg-transparent text-ink flex items-center justify-center cursor-pointer hover:bg-surface-2 transition-colors shrink-0"
        >
          <Icon name="record" size={20} />
        </button>

        <button
          type="submit"
          aria-label="Send"
          className="w-11.5 h-11.5 rounded-input border-0 bg-accent text-accent-ink flex items-center justify-center cursor-pointer hover:opacity-90 transition-opacity shrink-0 shadow-xs"
        >
          <Icon name="send" size={20} />
        </button>
      </form>
    </div>
  );
}
