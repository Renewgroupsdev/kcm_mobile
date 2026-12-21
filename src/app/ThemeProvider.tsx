import React, { PropsWithChildren } from 'react';
import { isFieldMode, ThemeProvider as BaseThemeProvider, useThemePreference } from '@/core/theme';
import { useSessionStore } from '@/core/session';

/** App theme: light/dark from the Profile switch, field mode from the active role. */
export function ThemeProvider({ children }: PropsWithChildren) {
  const mode = useThemePreference(s => s.mode);
  const roles = useSessionStore(s => s.user?.roles);
  const activeRole = useSessionStore(s => s.activeRole);
  return <BaseThemeProvider initialMode={mode} field={isFieldMode(roles, activeRole)}>{children}</BaseThemeProvider>;
}
