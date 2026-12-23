import { Platform, ViewStyle } from 'react-native';
import { ColorTokens, darkColors, lightColors, radius, spacing, touch, typography } from './tokens';

export type ThemeMode = 'light' | 'dark';
export type StatusTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

/** Status string -> tone. Can be overridden by server config later. */
export const defaultStatusMap: Record<string, StatusTone> = {
  PRESENT: 'success', ABSENT: 'danger', LEAVE: 'info', NOT_MARKED: 'warning',
  APPROVED: 'success', COMPLETED: 'success', CLOSED: 'success', PAID: 'success', OK: 'success',
  PENDING: 'warning', PARTIAL: 'warning', IN_TRANSIT: 'warning', REQUESTED: 'warning',
  OPEN: 'info', DISPATCHED: 'info', IN_PROGRESS: 'info', REASON_GIVEN: 'info',
  REJECTED: 'danger', OVERDUE: 'danger', DAMAGED: 'danger', LOST: 'danger', CANCELLED: 'danger',
};

export interface Theme {
  mode: ThemeMode;
  colors: ColorTokens;
  spacing: typeof spacing;
  radius: typeof radius;
  typography: typeof typography;
  touch: typeof touch;
  statusMap: Record<string, StatusTone>;
  /** Field mode (OPERATOR/DRIVER/STOREKEEPER): text scale and extra-large buttons. */
  field: boolean;
  fontScale: number;
  elevation: { card: ViewStyle; sheet: ViewStyle; fab: ViewStyle };
}

function shadow(color: string, opacity: number, blur: number, y: number, elev: number): ViewStyle {
  return Platform.select<ViewStyle>({
    ios: { shadowColor: color, shadowOpacity: opacity, shadowRadius: blur, shadowOffset: { width: 0, height: y } },
    default: { elevation: elev },
  }) as ViewStyle;
}

/** Builds a theme. `colorOverrides` lets config/server change the palette at runtime. */
export function createTheme(
  mode: ThemeMode,
  colorOverrides?: Partial<ColorTokens>,
  statusMap?: Record<string, StatusTone>,
  field = false,
): Theme {
  const colors = { ...(mode === 'dark' ? darkColors : lightColors), ...colorOverrides };
  return {
    mode,
    colors,
    spacing,
    radius,
    typography,
    touch,
    statusMap: { ...defaultStatusMap, ...statusMap },
    field,
    fontScale: field ? 1.15 : 1,
    elevation: {
      card: shadow(colors.shadow, 0.08, 6, 2, 2),
      sheet: shadow(colors.shadow, 0.16, 12, -4, 8),
      fab: shadow(colors.shadow, 0.24, 10, 4, 6),
    },
  };
}

/** Resolves a status string to foreground/background colours. */
export function statusColors(theme: Theme, status: string): { fg: string; bg: string } {
  const tone = theme.statusMap[status.toUpperCase()] ?? 'neutral';
  const c = theme.colors;
  switch (tone) {
    case 'success': return { fg: c.success, bg: c.successBg };
    case 'warning': return { fg: c.warning, bg: c.warningBg };
    case 'danger': return { fg: c.danger, bg: c.dangerBg };
    case 'info': return { fg: c.info, bg: c.infoBg };
    default: return { fg: c.textSecondary, bg: c.surfaceAlt };
  }
}
