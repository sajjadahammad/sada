'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Icon } from '@/components/icons/Icon';
import { getI18n, SupportedLanguage } from '@/lib/i18n';

import { createClient } from '@/lib/supabase/client';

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
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || loading) return;
    setLoading(true);
    setErrorMsg(null);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/callback?next=/update-password`,
      });
      if (error) {
        setErrorMsg(error.message);
      } else {
        setSubmitted(true);
        if (onSubmitEmail) onSubmitEmail(email.trim());
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Reset failed';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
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

      {submitted ? (
        <div className="p-4 rounded-xl bg-accent-soft text-accent-text text-body font-medium animate-fade-up">
          {s.sent} — Check your email inbox for the reset link.
        </div>
      ) : (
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

          {errorMsg && (
            <div className="p-3 px-4 rounded-xl bg-red-soft text-red text-caption font-medium animate-fade-up">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="h-13.5 rounded-input border-0 bg-accent text-accent-ink text-body font-semibold cursor-pointer hover:opacity-90 transition-opacity flex items-center justify-center shadow-xs disabled:opacity-60"
          >
            {loading ? s.working : s.resetBtn}
          </button>
        </form>
      )}
    </div>
  );
}
