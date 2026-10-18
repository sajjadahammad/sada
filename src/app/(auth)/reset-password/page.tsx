'use client';

import React, { useContext } from 'react';
import { useRouter } from 'next/navigation';
import { AuthContext } from '../layout';
import { ResetPasswordForm } from '@/features/auth/ResetPasswordForm';

export default function ResetPasswordPage() {
  const { lang } = useContext(AuthContext);
  const router = useRouter();

  return (
    <ResetPasswordForm
      lang={lang}
      onSubmitEmail={() => router.push('/verify-email')}
    />
  );
}
