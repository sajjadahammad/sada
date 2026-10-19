'use client';

import React, { useContext } from 'react';
import { AuthContext } from '../layout';
import { UpdatePasswordForm } from '@/features/auth/UpdatePasswordForm';

export default function UpdatePasswordPage() {
  const { lang } = useContext(AuthContext);
  return <UpdatePasswordForm lang={lang} />;
}
