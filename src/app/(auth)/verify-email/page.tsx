'use client';

import React, { useContext, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AuthContext } from '../layout';
import { VerifyEmailCard } from '@/features/auth/VerifyEmailCard';

function VerifyEmailContent() {
  const { lang } = useContext(AuthContext);
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get('email') || 'demo@sada.studio';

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
