import React, { PropsWithChildren } from 'react';
import { I18nextProvider } from 'react-i18next';
import { i18n } from '@/core/i18n';

/** Provides i18next (initialised in bootstrap before first render of real screens). */
export function I18nProvider({ children }: PropsWithChildren) {
  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>;
}
