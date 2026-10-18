'use client';

import React, { useContext } from 'react';
import { useRouter } from 'next/navigation';
import { AuthContext } from '../layout';
import { VerifyEmailCard } from '@/features/auth/VerifyEmailCard';

export default function VerifyEmailPage() {
  const { lang } = useContext(AuthContext);
  const router = useRouter();

  return (
    <VerifyEmailCard
      lang={lang}
      email="you@studio.com"
      onUseDifferentEmail={() => router.push('/sign-up')}
    />
  );
}
