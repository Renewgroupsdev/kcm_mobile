import { useContext, useMemo } from 'react';
import { ImageStyle, StyleSheet, TextStyle, ViewStyle } from 'react-native';
import { ThemeContext, ThemeContextValue } from './ThemeProvider';
import { Theme } from './theme';

/** Returns the full theme controller. Must be used under ThemeProvider. */
export function useThemeController(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}

/** Returns the current theme. */
export function useTheme(): Theme {
  return useThemeController().theme;
}

type Styles = Record<string, ViewStyle | TextStyle | ImageStyle>;

/**
 * Creates a theme-aware style hook.
 * @example const useStyles = makeStyles(t => ({ box: { backgroundColor: t.colors.surface } }));
 */
export function makeStyles<T extends Styles>(factory: (theme: Theme) => T) {
  return function useStyles(): T {
    const theme = useTheme();
    return useMemo(() => StyleSheet.create(factory(theme)) as T, [theme]);
  };
}
