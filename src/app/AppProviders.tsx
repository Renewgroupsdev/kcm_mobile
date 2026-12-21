import React, { PropsWithChildren } from 'react';
import { QueryProvider } from '@/app/QueryProvider';
import { I18nProvider } from '@/app/I18nProvider';
import { ThemeProvider } from '@/app/ThemeProvider';

/** Composes all app-wide providers. */
export function AppProviders({ children }: PropsWithChildren) {
  return (
    <QueryProvider>
      <I18nProvider>
        <ThemeProvider>{children}</ThemeProvider>
      </I18nProvider>
    </QueryProvider>
  );
}
