'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { KhatamStar } from '@/components/brand/KhatamStar';
import { Icon } from '@/components/icons/Icon';
import { getI18n, SupportedLanguage } from '@/lib/i18n';

import { createClient } from '@/lib/supabase/client';

export interface SignInFormProps {
  lang?: SupportedLanguage;
  onSuccess?: () => void;
  className?: string;
}

export function SignInForm({
  lang = 'en',
  onSuccess,
  className = '',
}: SignInFormProps) {
  const router = useRouter();
  const s = getI18n(lang);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showDemoToast, setShowDemoToast] = useState(true);

  const handleUseDemoAccount = async (autoSubmit: boolean = false) => {
    setEmail('demo@sada.studio');
    setPassword('demo123456');

    if (autoSubmit) {
      setLoading(true);
      setErrorMsg(null);
      try {
        const supabase = createClient();
        const { error } = await supabase.auth.signInWithPassword({
          email: 'demo@sada.studio',
          password: 'demo123456',
        });

        if (error) {
          setErrorMsg(error.message);
          setLoading(false);
          return;
        }

        if (onSuccess) {
          onSuccess();
        } else {
          router.push('/notes');
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Sign in failed';
        setErrorMsg(msg);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setErrorMsg(null);

    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        if (error.message.includes('Email not confirmed')) {
          // Attempt auto-confirm helper
          const confirmRes = await fetch('/api/auth/confirm', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: email.trim() }),
          });
          if (confirmRes.ok) {
            // retry login
            const retry = await supabase.auth.signInWithPassword({
              email: email.trim(),
              password,
            });
            if (!retry.error) {
              if (onSuccess) onSuccess();
              else router.push('/notes');
              return;
            }
          }
        }
        setErrorMsg(error.message);
        setLoading(false);
        return;
      }

      if (onSuccess) {
        onSuccess();
      } else {
        router.push('/notes');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Sign in failed';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`flex flex-col gap-6 ${className}`}>
      {/* Route Switcher Segmented Control */}
      <div className="flex gap-1 p-1 rounded-input bg-surface-2">
        <Link
          href="/sign-in"
          className="flex-1 h-10.5 rounded-xl border-0 bg-surface text-ink font-semibold text-caption flex items-center justify-center no-underline shadow-xs"
        >
          {s.signin}
        </Link>
        <Link
          href="/sign-up"
          className="flex-1 h-10.5 rounded-xl border-0 bg-transparent text-muted font-normal text-caption flex items-center justify-center no-underline hover:text-ink transition-colors"
        >
          {s.signup}
        </Link>
      </div>

      {/* Headings */}
      <div className="flex flex-col gap-2 animate-fade-up">
        <h2 className="m-0 font-display font-semibold text-title-lg leading-tight">
          {s.welcome}
        </h2>
        <p className="m-0 text-body text-muted leading-relaxed">
          {s.welcomeSub}
        </p>
      </div>

      {/* Sign In Form */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {/* Email Field */}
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
            className="h-12.5 px-4 rounded-input border-1.5 border-accent bg-surface text-ink text-body focus:outline-none transition-colors"
          />
        </label>

        {/* Password Field */}
        <label className="flex flex-col gap-2">
          <div className="flex justify-between items-center text-caption font-medium">
            <span>{s.password}</span>
            <Link
              href="/reset-password"
              className="text-caption text-accent-text hover:underline cursor-pointer no-underline"
            >
              {s.forgot}
            </Link>
          </div>
          <div className="flex items-center h-12.5 pe-1.5 ps-4 rounded-input border border-line bg-surface focus-within:border-accent transition-colors">
            <input
              type={showPw ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              dir="ltr"
              className="flex-1 min-w-0 border-0 bg-transparent text-ink text-body outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPw(!showPw)}
              className="h-9.5 px-3 rounded-lg border-0 bg-surface-2 text-ink text-micro font-medium cursor-pointer hover:bg-surface-2/80 transition-colors"
            >
              {showPw ? s.hide : s.show}
            </button>
          </div>
        </label>

        {errorMsg && (
          <div className="p-3 px-4 rounded-xl bg-red-soft text-red text-caption font-medium animate-fade-up">
            {errorMsg}
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading}
          className="relative h-13.5 rounded-input border-0 bg-accent text-accent-ink text-body font-semibold cursor-pointer flex items-center justify-center gap-2.5 hover:opacity-90 transition-opacity shadow-xs mt-2"
        >
          {loading && (
            <span className="animate-spin-slow text-accent-ink">
              <KhatamStar size={22} strokeWidth={2.2} />
            </span>
          )}
          <span>{loading ? s.working : s.signin}</span>
        </button>

        {/* Quick Demo Fill Helper */}
        <div className="flex items-center justify-center pt-1">
          <button
            type="button"
            disabled={loading}
            onClick={() => handleUseDemoAccount(true)}
            className="text-micro text-muted hover:text-accent-text flex items-center gap-1.5 cursor-pointer border-0 bg-transparent transition-colors py-1 group"
          >
            <Icon name="sparkles" size={13} className="text-accent group-hover:scale-110 transition-transform" />
            <span>
              {lang === 'ar'
                ? 'أو سجّل الدخول فوراً بحساب العرض (demo@sada.studio)'
                : 'Or sign in with demo account (demo@sada.studio)'}
            </span>
          </button>
        </div>

        <p className="m-0 text-center text-micro leading-relaxed text-muted">
          {s.terms}
        </p>
      </form>

      {/* Floating Demo Suggestion Toast */}
      {showDemoToast && (
        <aside
          role="region"
          aria-label="Demo account credentials"
          className="fixed bottom-5 right-5 sm:bottom-6 sm:right-6 max-w-sm w-[calc(100vw-2.5rem)] sm:w-96 rounded-2xl bg-surface/95 backdrop-blur-md border border-accent/40 shadow-2xl p-4 z-50 animate-fade-up flex flex-col gap-3"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-accent-soft text-accent-text flex items-center justify-center shrink-0">
                <KhatamStar size={16} strokeWidth={2.2} />
              </div>
              <div className="flex flex-col">
                <span className="text-caption font-semibold text-ink">
                  {lang === 'ar' ? 'حساب تجريبي للاستكشاف' : 'Explore with Demo Account'}
                </span>
                <span className="text-[11px] text-muted">
                  {lang === 'ar'
                    ? 'جرّب صدى فوراً دون الحاجة لتسجيل حساب'
                    : 'Test voice notes & agent chat instantly'}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowDemoToast(false)}
              aria-label="Dismiss toast"
              className="w-7 h-7 rounded-lg text-muted hover:text-ink hover:bg-surface-2 transition-colors flex items-center justify-center cursor-pointer border-0 bg-transparent shrink-0"
            >
              <Icon name="x" size={14} />
            </button>
          </div>

          {/* Credentials Display Box */}
          <div className="p-2.5 rounded-xl bg-surface-2/80 border border-line text-[12px] flex flex-col gap-1 font-mono">
            <div className="flex items-center justify-between text-muted">
              <span>Email:</span>
              <span className="font-semibold text-ink select-all">demo@sada.studio</span>
            </div>
            <div className="flex items-center justify-between text-muted">
              <span>Password:</span>
              <span className="font-semibold text-ink select-all">demo123456</span>
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex items-center gap-2 pt-0.5">
            <button
              type="button"
              disabled={loading}
              onClick={() => handleUseDemoAccount(true)}
              className="flex-1 h-9.5 px-3.5 rounded-xl bg-accent text-accent-ink text-caption font-semibold cursor-pointer border-0 hover:opacity-90 transition-opacity flex items-center justify-center gap-1.5 shadow-xs"
            >
              <Icon name="sparkles" size={14} />
              <span>{lang === 'ar' ? 'دخول فوري تلقائي' : 'Auto-fill & Sign In'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleUseDemoAccount(false)}
              className="h-9.5 px-3.5 rounded-xl border border-line bg-surface text-ink text-caption font-medium cursor-pointer hover:bg-surface-2 transition-colors"
            >
              {lang === 'ar' ? 'تعبئة الحقول' : 'Auto-fill'}
            </button>
          </div>
        </aside>
      )}
    </div>
  );
}
