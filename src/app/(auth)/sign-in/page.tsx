'use client';

import React, { useContext, useState } from 'react';
import { AuthContext } from '../layout';
import { SignInForm } from '@/features/auth/SignInForm';
import { AuthSuccess } from '@/features/auth/AuthSuccess';

export default function SignInPage() {
  const { lang } = useContext(AuthContext);
  const [isSuccess, setIsSuccess] = useState(false);

  if (isSuccess) {
    return <AuthSuccess lang={lang} onBackToSignIn={() => setIsSuccess(false)} />;
  }

  return <SignInForm lang={lang} onSuccess={() => setIsSuccess(true)} />;
}
