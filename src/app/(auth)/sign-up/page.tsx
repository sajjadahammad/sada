'use client';

import React, { useContext } from 'react';
import { useRouter } from 'next/navigation';
import { AuthContext } from '../layout';
import { SignUpForm } from '@/features/auth/SignUpForm';

export default function SignUpPage() {
  const { lang } = useContext(AuthContext);
  const router = useRouter();

  return (
    <SignUpForm
      lang={lang}
      onSuccess={() => router.push('/verify-email')}
    />
  );
}
