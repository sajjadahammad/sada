'use client';

import React, { useContext, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AuthContext } from '../layout';
import { VerifyEmailCard } from '@/features/auth/VerifyEmailCard';

function VerifyEmailContent() {
  const { lang } = useContext(AuthContext);
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramEmail = searchParams.get('email');
  const [email, setEmail] = React.useState(paramEmail || '');

  React.useEffect(() => {
    if (paramEmail) {
      setEmail(paramEmail);
      if (typeof window !== 'undefined') {
        localStorage.setItem('sada_pending_email', paramEmail);
      }
    } else if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('sada_pending_email');
      if (stored) {
        setEmail(stored);
      }
    }
  }, [paramEmail]);

  return (
    <VerifyEmailCard
      lang={lang}
      email={email}
      onUseDifferentEmail={() => router.push('/sign-up')}
    />
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="text-center font-display p-6">Loading verification…</div>}>
      <VerifyEmailContent />
    </Suspense>
  );
}
