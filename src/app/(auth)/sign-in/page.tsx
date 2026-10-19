'use client';

import React, { useContext } from 'react';
import { useRouter } from 'next/navigation';
import { AuthContext } from '../layout';
import { SignInForm } from '@/features/auth/SignInForm';

export default function SignInPage() {
  const { lang } = useContext(AuthContext);
  const router = useRouter();

  return (
    <SignInForm
      lang={lang}
      onSuccess={() => router.push('/notes')}
    />
  );
}
