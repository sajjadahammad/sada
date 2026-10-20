'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { mutate } from 'swr';
import useSWRMutation from 'swr/mutation';
import { KhatamStar } from '@/components/brand/KhatamStar';
import { Icon } from '@/components/icons/Icon';
import { getI18n, SupportedLanguage } from '@/lib/i18n';

import { createClient } from '@/lib/supabase/client';

type Credentials = { email: string; password: string };

export interface SignInFormProps {
  lang?: SupportedLanguage;
  onSuccess?: () => void;
  className?: string;
}

// Must match the password of this user in Supabase Auth (verified working); change both together.
const DEMO_ACCOUNT = { email: 'demo@sada.studio', password: 'Password123!' };

/** Turn a Supabase auth error into something a person can act on. */
function describeSignInError(
  err: { code?: string; status?: number; message?: string },
  lang: SupportedLanguage,
  isDemo: boolean
): string {
  const ar = lang === 'ar';
  const code = err.code ?? '';
  const msg = err.message ?? '';

  if (code === 'invalid_credentials' || /invalid login credentials/i.test(msg)) {
    if (isDemo) {
      return ar
        ? 'لم يعمل الدخول بحساب العرض، ربما تم تغيير كلمة المرور. سجّل الدخول بحسابك أو أنشئ حساباً جديداً.'
        : "The demo account's password didn't work. It may have been changed. Sign in with your own account or create one.";
    }
    return ar
      ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة. حاول مرة أخرى.'
      : 'Incorrect email or password. Please try again.';
  }
  if (code === 'email_not_confirmed' || /email not confirmed/i.test(msg)) {
    return ar ? 'لم يتم تأكيد بريدك الإلكتروني بعد.' : 'Your email address has not been confirmed yet.';
  }
  if (err.status === 429 || /rate limit|too many/i.test(code + msg)) {
    return ar ? 'محاولات كثيرة. انتظر دقيقة ثم حاول مجدداً.' : 'Too many attempts. Please wait a minute and try again.';
  }
  if (/failed to fetch|network/i.test(msg)) {
    return ar ? 'تعذّر الاتصال. تحقق من الإنترنت وحاول مجدداً.' : 'Could not reach the server. Check your connection and try again.';
  }
  return ar ? 'تعذّر تسجيل الدخول. حاول مرة أخرى.' : 'Sign in failed. Please try again.';
}

export function SignInForm({
  lang = 'en',
  onSuccess,
  className = '',
}: SignInFormProps) {
  const s = getI18n(lang);
  const passwordRef = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showDemoToast, setShowDemoToast] = useState(true);
  const [unconfirmedEmail, setUnconfirmedEmail] = useState<string | null>(null);
  const [resent, setResent] = useState(false);

  // /auth/callback sends people back here when an emailed link is expired or already used.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('error') === 'link') {
      setErrorMsg(
        lang === 'ar'
          ? 'انتهت صلاحية رابط البريد أو تم استخدامه. اطلب رابطاً جديداً.'
          : 'That email link has expired or was already used. Request a new one.'
      );
    }
  }, [lang]);

  const { trigger: resendConfirmation, isMutating: resending } = useSWRMutation(
    'supabase/resend-confirmation',
    async (_key: string, { arg }: { arg: string }) => {
      const { error } = await createClient().auth.resend({
        type: 'signup',
        email: arg,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      });
      if (error) throw error;
    }
  );

  // Sign-in is a mutation, not a cached read: useSWRMutation gives us trigger() and an in-flight flag.
  const { trigger: signInRequest, isMutating: loading } = useSWRMutation(
    'supabase/sign-in',
    async (_key: string, { arg }: { arg: Credentials }) => {
      const { error } = await createClient().auth.signInWithPassword(arg);
      if (error) throw error;
      const { error: signOutError } = await createClient().auth.signOut({ scope: 'others' });
      if (signOutError) throw signOutError;
    }
  );

  const signIn = async (credentials: Credentials, isDemo = false) => {
    if (loading) return;
    setErrorMsg(null);
    setUnconfirmedEmail(null);
    setResent(false);

    try {
      await signInRequest(credentials);

      // Drop everything SWR cached for the previous session so another account never sees stale notes/tasks.
      await mutate(() => true, undefined, { revalidate: false });

      if (onSuccess) onSuccess();
      // A fresh request avoids reusing a protected-route redirect cached before sign-in.
      else window.location.replace('/notes');
    } catch (err: unknown) {
      const e = err as { code?: string; status?: number; message?: string };
      setErrorMsg(describeSignInError(e ?? {}, lang, isDemo));
      if (e?.code === 'email_not_confirmed') setUnconfirmedEmail(credentials.email);
      // A wrong password is retried from scratch: clear it and put the cursor back in the field.
      setPassword('');
      passwordRef.current?.focus();
    }
  };

  const handleUseDemoAccount = (autoSubmit: boolean = false) => {
    setEmail(DEMO_ACCOUNT.email);
    setPassword(DEMO_ACCOUNT.password);
    setErrorMsg(null);
    if (autoSubmit) signIn(DEMO_ACCOUNT, true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const isDemo = email.trim().toLowerCase() === DEMO_ACCOUNT.email;
    signIn({ email: email.trim(), password }, isDemo);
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
              ref={passwordRef}
              type={showPw ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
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
          <div
            role="alert"
            className="p-3 px-4 rounded-xl bg-red-soft text-red text-caption font-medium animate-fade-up"
          >
            {errorMsg}
          </div>
        )}

        {unconfirmedEmail && (
          <button
            type="button"
            disabled={resending || resent}
            onClick={async () => {
              try {
                await resendConfirmation(unconfirmedEmail);
                setResent(true);
              } catch {
                setErrorMsg(lang === 'ar' ? 'تعذّر إرسال الرابط. حاول مرة أخرى.' : 'Could not send the link. Please try again.');
              }
            }}
            className="self-start border-0 bg-transparent p-0 text-caption text-accent-text cursor-pointer hover:underline disabled:opacity-60 disabled:no-underline"
          >
            {resent ? s.sent : s.resend}
          </button>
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
          className="relative mt-2 w-full rounded-2xl bg-surface/95 backdrop-blur-md border border-accent/40 shadow-2xl p-4 z-50 animate-fade-up flex flex-col gap-3"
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
              <span className="font-semibold text-ink select-all">{DEMO_ACCOUNT.email}</span>
            </div>
            <div className="flex items-center justify-between text-muted">
              <span>Password:</span>
              <span className="font-semibold text-ink select-all">{DEMO_ACCOUNT.password}</span>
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
