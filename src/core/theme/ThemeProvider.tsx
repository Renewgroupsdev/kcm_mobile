import React, { PropsWithChildren, createContext, useCallback, useEffect, useMemo, useState } from 'react';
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
  field?: boolean;
}

/** Provides the theme. Light by default (outdoor readability). */
export function ThemeProvider({ children, initialMode = 'light', statusMap, field = false }: Props) {
  const [mode, setMode] = useState<ThemeMode>(initialMode);
  const [overrides, setOverrides] = useState<Partial<ColorTokens> | undefined>();
  const theme = useMemo(() => createTheme(mode, overrides, statusMap, field), [mode, overrides, statusMap, field]);
  const setColorOverrides = useCallback((o?: Partial<ColorTokens>) => setOverrides(o), []);
  const value = useMemo(() => ({ theme, setMode, setColorOverrides }), [theme, setColorOverrides]);
  useEffect(() => { setMode(initialMode); }, [initialMode]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
