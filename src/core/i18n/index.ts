import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { ENV } from '@/config/env';
import en from './locales/en/common.json';
import ta from './locales/ta/common.json';
import hi from './locales/hi/common.json';
import bn from './locales/bn/common.json';
import { formLabelsEn } from '@/data/mock/seed/forms';

export const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'bn', label: 'বাংলা' },
] as const;

/** Initialises i18next once. Missing keys in ta/hi/bn fall back to English. */
export async function initI18n(): Promise<void> {
  if (i18n.isInitialized) {
    return;
  }
  await i18n.use(initReactI18next).init({
    resources: { en: { common: { ...en, form: formLabelsEn } }, ta: { common: ta }, hi: { common: hi }, bn: { common: bn } },
    lng: ENV.DEFAULT_LANGUAGE,
    fallbackLng: 'en',
    defaultNS: 'common',
    ns: ['common'],
    interpolation: { escapeValue: false },
    returnNull: false,
    /** A key with no text must never show its code name ("attendance.save"): show its last word, spaced, instead. */
    parseMissingKeyHandler: (key: string) => (key.split('.').pop() ?? key).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, ch => ch.toUpperCase()),
  });
}

/** Dev hot reload: i18next keeps its first-loaded texts, so push the freshly imported ones in (no full restart needed for new keys). */
if (i18n.isInitialized) {
  i18n.addResourceBundle('en', 'common', { ...en, form: formLabelsEn }, true, true);
  i18n.addResourceBundle('ta', 'common', ta, true, true);
  i18n.addResourceBundle('hi', 'common', hi, true, true);
  i18n.addResourceBundle('bn', 'common', bn, true, true);
  i18n.emit('languageChanged', i18n.language);
}

export { i18n };
