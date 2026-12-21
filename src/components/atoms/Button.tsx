import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { makeStyles, useTheme } from '@/core/theme';
import { AppText } from './AppText';
import { Icon, IconName } from './Icon';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'md' | 'lg' | 'xl';

export interface ButtonProps {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  leftIcon?: IconName;
  fullWidth?: boolean;
  accessibilityLabel?: string;
}

const useStyles = makeStyles(t => ({
  base: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderRadius: t.radius.md, paddingHorizontal: t.spacing.lg },
  md: { minHeight: t.touch.buttonMd },
  lg: { minHeight: t.touch.buttonLg },
  xl: { minHeight: t.touch.buttonXl },
  full: { alignSelf: 'stretch' },
  pressed: { opacity: 0.85 },
  icon: { marginRight: t.spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center' },
}));

/** Theme-aware button. Sizes: md 48, lg 52, xl 60 (field screens). */
export function Button({
  title, onPress, variant = 'primary', size: sizeProp, loading, disabled, leftIcon, fullWidth, accessibilityLabel,
}: ButtonProps) {
  const s = useStyles();
  const { colors, field } = useTheme();
  const size: ButtonSize = sizeProp ?? (field ? 'xl' : 'lg');
  const off = disabled || loading;
  const map = {
    primary: { bg: colors.primary, fg: colors.primaryContrast, border: colors.primary },
    secondary: { bg: colors.surfaceAlt, fg: colors.primary, border: colors.surfaceAlt },
    outline: { bg: 'transparent', fg: colors.primary, border: colors.primary },
    ghost: { bg: 'transparent', fg: colors.primary, border: 'transparent' },
    danger: { bg: colors.danger, fg: colors.white, border: colors.danger },
  }[variant];
  const bg = off && variant !== 'ghost' && variant !== 'outline' ? colors.disabled : map.bg;
  const fg = off ? colors.disabledText : map.fg;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [
        s.base, s[size], fullWidth && s.full,
        { backgroundColor: bg, borderWidth: StyleSheet.hairlineWidth * 2, borderColor: off ? colors.disabled : map.border },
        pressed && s.pressed,
      ]}>
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={s.row}>
          {leftIcon ? <View style={s.icon}><Icon name={leftIcon} size={size === 'xl' ? 26 : 22} color={fg} /></View> : null}
          <AppText variant={size === 'xl' ? 'h2' : 'h3'} style={{ color: fg }}>{title}</AppText>
        </View>
      )}
    </Pressable>
  );
}
