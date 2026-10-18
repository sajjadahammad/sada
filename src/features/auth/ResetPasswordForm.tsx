'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Icon } from '@/components/icons/Icon';
import { getI18n, SupportedLanguage } from '@/lib/i18n';

export interface ResetPasswordFormProps {
  lang?: SupportedLanguage;
  onSubmitEmail?: (email: string) => void;
  className?: string;
}

export function ResetPasswordForm({
  lang = 'en',
  onSubmitEmail,
  className = '',
}: ResetPasswordFormProps) {
  const s = getI18n(lang);
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitted(true);
    if (onSubmitEmail) onSubmitEmail(email);
  };

  return (
    <div
      className={`flex flex-col gap-5 animate-fade-up ${className}`}
    >
      {/* Back to Sign In Link */}
      <Link
        href="/sign-in"
        className="self-start flex items-center gap-1.5 border-0 bg-transparent p-0 text-caption text-muted hover:text-ink transition-colors no-underline cursor-pointer"
      >
        <Icon
          name="back"
          size={16}
          strokeWidth={2}
          className={lang === 'ar' ? 'rotate-180' : ''}
        />
        <span>{s.back}</span>
      </Link>

      {/* Headings */}
      <div className="flex flex-col gap-2">
        <h2 className="m-0 font-display font-semibold text-title-lg leading-tight">
          {s.resetT}
        </h2>
        <p className="m-0 text-body leading-relaxed text-muted">
          {s.resetSub}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-2">
          <span className="text-caption font-medium">{s.email}</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@studio.com"
            dir="ltr"
            className="h-12.5 px-4 rounded-input border border-line bg-surface text-ink text-body focus:border-accent outline-none transition-colors"
          />
        </label>

        <button
          type="submit"
          className="h-13.5 rounded-input border-0 bg-accent text-accent-ink text-body font-semibold cursor-pointer hover:opacity-90 transition-opacity flex items-center justify-center shadow-xs"
        >
          {s.resetBtn}
        </button>
      </form>
    </div>
  );
}
