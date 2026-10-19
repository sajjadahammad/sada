'use client';

import React, { Suspense, useContext } from 'react';
import { useSearchParams } from 'next/navigation';
import { AuthContext } from '../layout';
import { VerifyEmailPanel } from '@/features/auth/VerifyEmailPanel';

function VerifyEmail() {
  const { lang } = useContext(AuthContext);
  const email = useSearchParams().get('email') ?? '';
  return <VerifyEmailPanel lang={lang} email={email} />;
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={null}>
      <VerifyEmail />
    </Suspense>
  );
}
