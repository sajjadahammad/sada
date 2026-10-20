'use client';

import React, { useContext } from 'react';
import { AuthContext } from '../layout';
import { SignInForm } from '@/features/auth/SignInForm';

export default function SignInPage() {
  const { lang } = useContext(AuthContext);

  return <SignInForm lang={lang} />;
}
