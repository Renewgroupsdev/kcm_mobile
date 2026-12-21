import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { ENV } from '@/config/env';
import en from './locales/en/common.json';
import ta from './locales/ta/common.json';
import hi from './locales/hi/common.json';
import { formLabelsEn } from '@/data/mock/seed/forms';

export const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'hi', label: 'हिन्दी' },
] as const;

/** Initialises i18next once. Missing keys in ta/hi fall back to English. */
export async function initI18n(): Promise<void> {
  if (i18n.isInitialized) {
    return;
  }
  await i18n.use(initReactI18next).init({
    resources: { en: { common: { ...en, form: formLabelsEn } }, ta: { common: ta }, hi: { common: hi } },
    lng: ENV.DEFAULT_LANGUAGE,
    fallbackLng: 'en',
    defaultNS: 'common',
    ns: ['common'],
    interpolation: { escapeValue: false },
    returnNull: false,
  });
}

export { i18n };
