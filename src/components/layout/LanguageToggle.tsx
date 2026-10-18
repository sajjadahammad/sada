import React from 'react';
import { SupportedLanguage } from '@/lib/i18n';

export interface LanguageToggleProps {
  lang: SupportedLanguage;
  onChange: (lang: SupportedLanguage) => void;
  className?: string;
}

export function LanguageToggle({
  lang,
  onChange,
  className = '',
}: LanguageToggleProps) {
  return (
    <div
      role="group"
      aria-label="Language selection"
      className={`inline-flex items-center p-1 bg-surface-2 border border-line rounded-input ${className}`}
    >
      <button
        type="button"
        onClick={() => onChange('en')}
        aria-pressed={lang === 'en'}
        className={`px-3 py-1 rounded-chip text-caption font-medium transition-all cursor-pointer ${
          lang === 'en'
            ? 'bg-surface text-ink font-semibold shadow-xs'
            : 'bg-transparent text-muted hover:text-ink'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => onChange('ar')}
        aria-pressed={lang === 'ar'}
        className={`px-3 py-1 rounded-chip text-caption font-medium font-display transition-all cursor-pointer ${
          lang === 'ar'
            ? 'bg-surface text-ink font-semibold shadow-xs'
            : 'bg-transparent text-muted hover:text-ink'
        }`}
      >
        عربي
      </button>
    </div>
  );
}
