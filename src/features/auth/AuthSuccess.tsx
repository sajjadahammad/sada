import React from 'react';
import Link from 'next/link';
import { Icon } from '@/components/icons/Icon';
import { getI18n, SupportedLanguage } from '@/lib/i18n';

export interface AuthSuccessProps {
  lang?: SupportedLanguage;
  onBackToSignIn?: () => void;
  className?: string;
}

export function AuthSuccess({
  lang = 'en',
  onBackToSignIn,
  className = '',
}: AuthSuccessProps) {
  const s = getI18n(lang);

  return (
    <div
      className={`flex flex-col items-center gap-4.5 text-center animate-fade-up ${className}`}
    >
      {/* Arch Success Badge */}
      <div className="w-21 h-24 rounded-t-full rounded-b-2xl bg-accent text-accent-ink flex items-center justify-center animate-pop">
        <Icon name="check" size={36} strokeWidth={2.4} />
      </div>

      <h2 className="m-0 font-display font-semibold text-title-lg">
        {s.done}
      </h2>

      <Link
        href="/notes"
        className="flex items-center justify-center w-full h-13.5 rounded-input bg-accent text-accent-ink no-underline text-body font-semibold hover:opacity-90 transition-opacity shadow-xs"
      >
        {s.go}
      </Link>

      <button
        type="button"
        onClick={onBackToSignIn}
        className="border-0 bg-transparent text-caption text-muted hover:text-ink transition-colors cursor-pointer"
      >
        {s.back}
      </button>
    </div>
  );
}
