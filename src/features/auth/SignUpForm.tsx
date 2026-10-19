'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { mutate } from 'swr';
import useSWRMutation from 'swr/mutation';
import { KhatamStar } from '@/components/brand/KhatamStar';
import { getI18n, SupportedLanguage } from '@/lib/i18n';

import { createClient } from '@/lib/supabase/client';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface SignUpFormProps {
  lang?: SupportedLanguage;
  onSuccess?: () => void;
  className?: string;
}

export function SignUpForm({
  lang = 'en',
  onSuccess,
  className = '',
}: SignUpFormProps) {
  const router = useRouter();
  const s = getI18n(lang);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const ar = lang === 'ar';

  // Sign-up is a mutation: Supabase emails a confirmation link and the account stays unusable until it is clicked.
  const { trigger: signUpRequest, isMutating: loading } = useSWRMutation(
    'supabase/sign-up',
    async (_key: string, { arg }: { arg: { email: string; password: string; name: string } }) => {
      const { data, error } = await createClient().auth.signUp({
        email: arg.email,
        password: arg.password,
        options: {
          data: { full_name: arg.name },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) throw error;
      return { signedIn: !!data.session };
    }
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setErrorMsg(null);

    const cleanEmail = email.trim();
    if (!EMAIL_RE.test(cleanEmail)) {
      return setErrorMsg(ar ? 'أدخل بريداً إلكترونياً صحيحاً.' : 'Enter a valid email address.');
    }
    if (password.length < 8 || password.length > 128) {
      return setErrorMsg(ar ? 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.' : 'Password must be at least 8 characters.');
    }

    try {
      const { signedIn } = await signUpRequest({ email: cleanEmail, password, name: name.trim().slice(0, 100) });
      await mutate(() => true, undefined, { revalidate: false });

      if (signedIn) {
        // Only when the project has email confirmation switched off.
        if (onSuccess) onSuccess();
        else router.push('/notes');
      } else {
        // Same screen whether or not the address already has an account, so it can't be used to probe for users.
        router.push(`/verify-email?email=${encodeURIComponent(cleanEmail)}`);
      }
    } catch (err: unknown) {
      const e2 = err as { code?: string; status?: number; message?: string };
      if (e2?.status === 429 || /rate limit/i.test(`${e2?.code} ${e2?.message}`)) {
        setErrorMsg(ar ? 'محاولات كثيرة. انتظر قليلاً ثم أعد المحاولة.' : 'Too many attempts. Please wait a bit and try again.');
      } else if (e2?.code === 'weak_password') {
        setErrorMsg(e2.message || (ar ? 'كلمة المرور ضعيفة.' : 'That password is too weak.'));
      } else {
        setErrorMsg(ar ? 'تعذّر إنشاء الحساب. حاول مرة أخرى.' : 'Could not create the account. Please try again.');
      }
    }
  };

  return (
    <div className={`flex flex-col gap-6 ${className}`}>
      {/* Route Switcher Segmented Control */}
      <div className="flex gap-1 p-1 rounded-input bg-surface-2">
        <Link
          href="/sign-in"
          className="flex-1 h-10.5 rounded-xl border-0 bg-transparent text-muted font-normal text-caption flex items-center justify-center no-underline hover:text-ink transition-colors"
        >
          {s.signin}
        </Link>
        <Link
          href="/sign-up"
          className="flex-1 h-10.5 rounded-xl border-0 bg-surface text-ink font-semibold text-caption flex items-center justify-center no-underline shadow-xs"
        >
          {s.signup}
        </Link>
      </div>

      {/* Headings */}
      <div className="flex flex-col gap-2 animate-fade-up">
        <h2 className="m-0 font-display font-semibold text-title-lg leading-tight">
          {s.create}
        </h2>
        <p className="m-0 text-body text-muted leading-relaxed">
          {s.createSub}
        </p>
      </div>

      {/* Sign Up Form */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {/* Full Name */}
        <label className="flex flex-col gap-2 animate-fade-up">
          <span className="text-caption font-medium">{s.name}</span>
          <input
            type="text"
            required
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            className="h-12.5 px-4 rounded-input border border-line bg-surface text-ink text-body focus:border-accent outline-none transition-colors"
          />
        </label>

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
          <span className="text-caption font-medium">{s.password}</span>
          <div className="flex items-center h-12.5 pe-1.5 ps-4 rounded-input border border-line bg-surface focus-within:border-accent transition-colors">
            <input
              type={showPw ? 'text' : 'password'}
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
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
          <span className="text-micro text-muted">{s.pwHint}</span>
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
          <span>{loading ? s.creating : s.signup}</span>
        </button>

        <p className="m-0 text-center text-micro leading-relaxed text-muted">
          {s.terms}
        </p>
      </form>
    </div>
  );
}
