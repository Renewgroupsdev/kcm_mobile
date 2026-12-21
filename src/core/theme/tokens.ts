/** Design tokens. The ONLY file in src/ allowed to contain raw colour values. */

export const lightColors = {
  primary: '#1B3A6B',
  primaryLight: '#2F6FD1',
  primaryContrast: '#FFFFFF',
  accent: '#1E88E5',
  background: '#F4F6FA',
  surface: '#FFFFFF',
  surfaceAlt: '#EEF2F8',
  border: '#D6DDE8',
  textPrimary: '#14213D',
  textSecondary: '#5B6B82',
  textMuted: '#8A97AB',
  success: '#2E7D32',
  successBg: '#E6F4EA',
  warning: '#B26A00',
  warningBg: '#FFF4E0',
  danger: '#C62828',
  dangerBg: '#FDECEC',
  info: '#1565C0',
  infoBg: '#E3EEFB',
  fuel: '#E08A00',
  ignition: '#2E5AAC',
  gps: '#2E7D32',
  overlay: 'rgba(10, 20, 40, 0.55)',
  shadow: '#0B1B3A',
  skeleton: '#E3E8F0',
  disabled: '#C9D1DE',
  disabledText: '#8A97AB',
  white: '#FFFFFF',
  black: '#000000',
};

export type ColorTokens = Record<keyof typeof lightColors, string>;

export const darkColors: ColorTokens = {
  primary: '#7FA8F0',
  primaryLight: '#9DBDF5',
  primaryContrast: '#0B1426',
  accent: '#64B5F6',
  background: '#0B1426',
  surface: '#14213D',
  surfaceAlt: '#1B2B4B',
  border: '#2B3D60',
  textPrimary: '#EEF2F8',
  textSecondary: '#B3BFD3',
  textMuted: '#8190A8',
  success: '#66BB6A',
  successBg: '#16301B',
  warning: '#FFB74D',
  warningBg: '#3A2A0E',
  danger: '#EF5350',
  dangerBg: '#3B1717',
  info: '#64B5F6',
  infoBg: '#10294B',
  fuel: '#FFA726',
  ignition: '#7FA8F0',
  gps: '#66BB6A',
  overlay: 'rgba(0, 0, 0, 0.65)',
  shadow: '#000000',
  skeleton: '#22345A',
  disabled: '#2B3D60',
  disabledText: '#6C7B94',
  white: '#FFFFFF',
  black: '#000000',
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 6, md: 10, lg: 16, pill: 999 } as const;

export interface TypographyToken {
  fontSize: number;
  lineHeight: number;
  fontWeight: '400' | '500' | '600' | '700';
}

export const typography = {
  display: { fontSize: 28, lineHeight: 34, fontWeight: '700' },
  h1: { fontSize: 22, lineHeight: 28, fontWeight: '700' },
  h2: { fontSize: 18, lineHeight: 24, fontWeight: '600' },
  h3: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400' },
  bodySmall: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400' },
} as const satisfies Record<string, TypographyToken>;

export type TypographyVariant = keyof typeof typography;

export const touch = { minTouch: 48, buttonMd: 48, buttonLg: 52, buttonXl: 60 } as const;
