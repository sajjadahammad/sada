'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { KhatamStar } from '@/components/brand/KhatamStar';
import { getI18n, SupportedLanguage } from '@/lib/i18n';

import { createClient } from '@/lib/supabase/client';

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
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setErrorMsg(null);

    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: name.trim(),
          },
        },
      });

      if (error) {
        setErrorMsg(error.message);
        setLoading(false);
        return;
      }

      // Auto-confirm in development workspace so user can use app immediately
      await fetch('/api/auth/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });

      // Sign in automatically
      const signInRes = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (typeof window !== 'undefined') {
        localStorage.setItem('sada_pending_email', email.trim());
      }

      if (!signInRes.error) {
        if (onSuccess) onSuccess();
        else router.push('/notes');
      } else {
        router.push(`/verify-email?email=${encodeURIComponent(email.trim())}`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Sign up failed';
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
