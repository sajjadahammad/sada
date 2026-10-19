'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import useSWRMutation from 'swr/mutation';
import { getI18n, SupportedLanguage } from '@/lib/i18n';
import { createClient } from '@/lib/supabase/client';

export interface UpdatePasswordFormProps {
  lang?: SupportedLanguage;
  className?: string;
}

/** Final step of "forgot password": the emailed link signs the person in, then they choose a new password. */
export function UpdatePasswordForm({ lang = 'en', className = '' }: UpdatePasswordFormProps) {
  const router = useRouter();
  const s = getI18n(lang);
  const ar = lang === 'ar';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [hasSession, setHasSession] = useState<boolean | null>(null);

  useEffect(() => {
    createClient()
      .auth.getUser()
      .then(({ data }) => setHasSession(!!data.user));
  }, []);

  const { trigger, isMutating } = useSWRMutation('supabase/update-password', async (_k: string, { arg }: { arg: string }) => {
    const { error: updateError } = await createClient().auth.updateUser({ password: arg });
    if (updateError) throw updateError;
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) return setError(ar ? 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.' : 'Password must be at least 8 characters.');
    if (password !== confirm) return setError(ar ? 'كلمتا المرور غير متطابقتين.' : 'The two passwords do not match.');
    try {
      await trigger(password);
      router.push('/notes');
    } catch (err) {
      setError((err as { message?: string })?.message || (ar ? 'تعذّر تحديث كلمة المرور.' : 'Could not update the password.'));
    }
  };

  if (hasSession === false) {
    return (
      <div className={`flex flex-col gap-4 animate-fade-up ${className}`}>
        <h2 className="m-0 font-display font-semibold text-title-lg leading-tight">{s.resetT}</h2>
        <p className="m-0 text-body leading-relaxed text-muted">
          {ar ? 'انتهت صلاحية الرابط أو تم استخدامه. اطلب رابطاً جديداً.' : 'This link has expired or was already used. Request a new one.'}
        </p>
        <Link href="/reset-password" className="self-start text-caption text-accent-text no-underline hover:underline">
          {s.resetBtn}
        </Link>
      </div>
    );
  }

  const field =
    'h-12.5 px-4 rounded-input border border-line bg-surface text-ink text-body focus:outline-none focus:border-accent transition-colors';

  return (
    <form onSubmit={submit} className={`flex flex-col gap-4 animate-fade-up ${className}`}>
      <h2 className="m-0 font-display font-semibold text-title-lg leading-tight">
        {ar ? 'اختر كلمة مرور جديدة' : 'Choose a new password'}
      </h2>
      <label className="flex flex-col gap-2">
        <span className="text-caption font-medium">{s.password}</span>
        <input type="password" autoComplete="new-password" dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
        <span className="text-micro text-muted">{s.pwHint}</span>
      </label>
      <label className="flex flex-col gap-2">
        <span className="text-caption font-medium">{ar ? 'تأكيد كلمة المرور' : 'Confirm password'}</span>
        <input type="password" autoComplete="new-password" dir="ltr" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={field} />
      </label>
      {error && (
        <div role="alert" className="p-3 px-4 rounded-xl bg-red-soft text-red text-caption font-medium">
          {error}
        </div>
      )}
      <button
        type="submit"
        disabled={isMutating || hasSession === null}
        className="h-13.5 rounded-input border-0 bg-accent text-accent-ink text-body font-semibold cursor-pointer hover:opacity-90 transition-opacity disabled:opacity-50"
      >
        {isMutating ? s.working : ar ? 'تحديث كلمة المرور' : 'Update password'}
      </button>
    </form>
  );
}
