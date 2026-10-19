'use client';

import React, { useState, useEffect } from 'react';
import { Icon } from '@/components/icons/Icon';
import { getI18n, SupportedLanguage } from '@/lib/i18n';

import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';

export interface VerifyEmailCardProps {
  email?: string;
  lang?: SupportedLanguage;
  onUseDifferentEmail?: () => void;
  className?: string;
}

export function VerifyEmailCard({
  email = '',
  lang = 'en',
  onUseDifferentEmail,
  className = '',
}: VerifyEmailCardProps) {
  const router = useRouter();
  const s = getI18n(lang);
  const [wait, setWait] = useState(30);
  const [resent, setResent] = useState(false);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;
    if (wait > 0) {
      timer = setInterval(() => {
        setWait((prev) => prev - 1);
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [wait]);

  const handleResend = async () => {
    if (wait === 0) {
      setWait(30);
      setResent(true);
      try {
        const supabase = createClient();
        await supabase.auth.resend({
          type: 'signup',
          email: email.trim(),
        });
      } catch (err) {
        console.error('Failed to resend confirmation email:', err);
      }
    }
  };

  const handleVerifyNow = async () => {
    setVerifying(true);
    try {
      const res = await fetch('/api/auth/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      if (res.ok) {
        router.push('/sign-in');
      }
    } catch (err) {
      console.error('Confirm error:', err);
    } finally {
      setVerifying(false);
    }
  };

  const resendLabel =
    resent && wait > 25
      ? s.sent
      : wait > 0
      ? `${s.resendIn} 0:${wait < 10 ? '0' : ''}${wait}`
      : s.resend;

  return (
    <div
      className={`flex flex-col items-center gap-4.5 text-center animate-fade-up ${className}`}
    >
      {/* Arch Gold Envelope with Ring Pulse */}
      <div className="relative w-21 h-24 select-none">
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-t-full rounded-b-2xl border-2 border-gold animate-ring pointer-events-none"
        />
        <div className="relative w-21 h-24 rounded-t-full rounded-b-2xl bg-gold-soft text-gold flex items-center justify-center">
          <Icon name="mail" size={34} strokeWidth={1.8} />
        </div>
      </div>

      <h2 className="m-0 font-display font-semibold text-title-lg">
        {s.verifyT}
      </h2>

      <p className="m-0 text-body leading-relaxed text-muted">
        {s.verifySub}{' '}
        <b dir="ltr" className="text-ink font-semibold">
          {email || 'your email'}
        </b>
      </p>

      {/* Direct Verification Action */}
      <button
        type="button"
        disabled={verifying}
        onClick={handleVerifyNow}
        className="w-full h-12.5 rounded-input border-0 bg-accent text-accent-ink text-body font-semibold cursor-pointer hover:opacity-90 transition-opacity flex items-center justify-center shadow-xs"
      >
        {verifying ? 'Confirming…' : 'Confirm & Sign In'}
      </button>

      {/* Resend Action with Live Tabular Timer */}
      <button
        type="button"
        disabled={wait > 0}
        onClick={handleResend}
        className={`w-full h-12.5 rounded-input border border-line bg-surface text-body font-mono tabular-nums transition-colors ${
          wait > 0
            ? 'text-muted cursor-not-allowed opacity-90'
            : 'text-accent-text hover:bg-surface-2 cursor-pointer font-medium'
        }`}
      >
        {resendLabel}
      </button>

      <button
        type="button"
        onClick={onUseDifferentEmail}
        className="border-0 bg-transparent text-caption text-accent-text hover:underline cursor-pointer"
      >
        {s.other}
      </button>
    </div>
  );
}
