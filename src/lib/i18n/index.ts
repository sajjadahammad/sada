import { en, I18nStrings } from './en';
import { ar } from './ar';

export type SupportedLanguage = 'en' | 'ar';
export type { I18nStrings };

export const dictionaries: Record<SupportedLanguage, I18nStrings> = {
  en,
  ar,
};

export function getI18n(lang: SupportedLanguage = 'en'): I18nStrings {
  return dictionaries[lang] || en;
}
