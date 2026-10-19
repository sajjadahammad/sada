'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import useSWRMutation from 'swr/mutation';
import { getI18n, SupportedLanguage } from '@/lib/i18n';
import { createClient } from '@/lib/supabase/client';

const COOLDOWN_SECONDS = 60;

export interface VerifyEmailPanelProps {
  lang?: SupportedLanguage;
  email: string;
  className?: string;
}

/** "Check your inbox" screen shown after sign-up, with a rate-limited resend. */
export function VerifyEmailPanel({ lang = 'en', email, className = '' }: VerifyEmailPanelProps) {
  const s = getI18n(lang);
  const ar = lang === 'ar';
  const [cooldown, setCooldown] = useState(COOLDOWN_SECONDS);
  const [resent, setResent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { trigger, isMutating } = useSWRMutation('supabase/resend-confirmation', async () => {
    const { error: resendError } = await createClient().auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    if (resendError) throw resendError;
  });

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const resend = async () => {
    setError(null);
    try {
      await trigger();
      setResent(true);
      setCooldown(COOLDOWN_SECONDS);
    } catch (err) {
      const status = (err as { status?: number })?.status;
      setError(
        status === 429
          ? ar ? 'محاولات كثيرة. انتظر قليلاً ثم أعد المحاولة.' : 'Too many attempts. Wait a bit and try again.'
          : ar ? 'تعذّر إرسال الرابط. حاول مرة أخرى.' : 'Could not send the link. Please try again.'
      );
    }
  };

  return (
    <div className={`flex flex-col gap-5 animate-fade-up ${className}`}>
      <div className="flex flex-col gap-2">
        <h2 className="m-0 font-display font-semibold text-title-lg leading-tight">{s.verifyT}</h2>
        <p className="m-0 text-body leading-relaxed text-muted">
          {s.verifySub} <strong dir="ltr" className="text-ink [overflow-wrap:anywhere]">{email}</strong>
        </p>
      </div>

      {resent && (
        <div role="status" className="p-3 px-4 rounded-xl bg-accent-soft text-accent-text text-caption font-medium">
          {s.sent}
        </div>
      )}
      {error && (
        <div role="alert" className="p-3 px-4 rounded-xl bg-red-soft text-red text-caption font-medium">
          {error}
        </div>
      )}

      <button
        type="button"
        onClick={resend}
        disabled={cooldown > 0 || isMutating}
        className="h-13.5 rounded-input border border-line bg-surface text-ink text-body font-semibold cursor-pointer hover:bg-surface-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {cooldown > 0 ? `${s.resendIn} ${cooldown}s` : s.resend}
      </button>

      <Link href="/sign-up" className="self-start text-caption text-accent-text no-underline hover:underline">
        {s.other}
      </Link>
    </div>
  );
}
