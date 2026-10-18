'use client';

import React, { useState } from 'react';
import { AuthHeroPanel } from '@/features/auth/AuthHeroPanel';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { SupportedLanguage } from '@/lib/i18n';

export const AuthContext = React.createContext<{
  lang: SupportedLanguage;
  setLang: (lang: SupportedLanguage) => void;
}>({
  lang: 'en',
  setLang: () => {},
});

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [lang, setLang] = useState<SupportedLanguage>('en');

  const isRtl = lang === 'ar';

  return (
    <AuthContext.Provider value={{ lang, setLang }}>
      <div
        data-sada="1"
        className="w-full min-h-screen flex flex-col lg:flex-row bg-bg text-ink font-ui"
      >
        {/* Left Hero Brand Panel */}
        <AuthHeroPanel className="hidden lg:flex" />

        {/* Right Form Column */}
        <main className="flex-1 basis-120 min-w-0 box-border p-8 sm:p-10 pb-12 flex flex-col justify-between">
          {/* Top Controls: Language Switcher & Theme Toggle */}
          <div className="flex justify-end items-center gap-2">
            <div className="flex gap-1 p-1 rounded-xl bg-surface-2">
              <button
                type="button"
                aria-pressed={lang === 'en'}
                onClick={() => setLang('en')}
                className={`h-8.5 min-w-13 px-3 rounded-lg border-0 text-caption cursor-pointer transition-all ${
                  lang === 'en'
                    ? 'bg-surface text-ink font-semibold shadow-xs'
                    : 'bg-transparent text-muted hover:text-ink font-normal'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                aria-pressed={lang === 'ar'}
                onClick={() => setLang('ar')}
                lang="ar"
                className={`h-8.5 min-w-13 px-3 rounded-lg border-0 text-caption cursor-pointer transition-all ${
                  lang === 'ar'
                    ? 'bg-surface text-ink font-semibold shadow-xs'
                    : 'bg-transparent text-muted hover:text-ink font-normal'
                }`}
              >
                عربي
              </button>
            </div>

            <ThemeToggle />
          </div>

          {/* Form Content Area with Dynamic RTL Support */}
          <div
            dir={isRtl ? 'rtl' : 'ltr'}
            lang={lang}
            className="flex-1 w-full max-w-105 mx-auto py-10 flex flex-col justify-center gap-6"
          >
            {children}
          </div>

          {/* Empty spacer to balance top */}
          <div />
        </main>
      </div>
    </AuthContext.Provider>
  );
}
