import React, { PropsWithChildren, createContext, useCallback, useMemo, useState } from 'react';
import { ColorTokens } from './tokens';
import { StatusTone, Theme, ThemeMode, createTheme } from './theme';

export interface ThemeContextValue {
  theme: Theme;
  setMode: (mode: ThemeMode) => void;
  /** Override palette keys at runtime (e.g. from server config). */
  setColorOverrides: (o: Partial<ColorTokens> | undefined) => void;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);

interface Props extends PropsWithChildren {
  initialMode?: ThemeMode;
  statusMap?: Record<string, StatusTone>;
}

/** Provides the theme. Light by default (outdoor readability). */
export function ThemeProvider({ children, initialMode = 'light', statusMap }: Props) {
  const [mode, setMode] = useState<ThemeMode>(initialMode);
  const [overrides, setOverrides] = useState<Partial<ColorTokens> | undefined>();
  const theme = useMemo(() => createTheme(mode, overrides, statusMap), [mode, overrides, statusMap]);
  const setColorOverrides = useCallback((o?: Partial<ColorTokens>) => setOverrides(o), []);
  const value = useMemo(() => ({ theme, setMode, setColorOverrides }), [theme, setColorOverrides]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
