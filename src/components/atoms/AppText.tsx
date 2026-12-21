import React from 'react';
import { StyleSheet, Text, TextProps, TextStyle } from 'react-native';
import { ColorTokens, TypographyVariant } from '@/core/theme/tokens';
import { useTheme } from '@/core/theme';

export interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  color?: keyof ColorTokens;
  align?: TextStyle['textAlign'];
  /** Aligned digits (for amounts / numbers). */
  tabular?: boolean;
  bold?: boolean;
}

/** Themed text. All user-visible text should pass through t() before reaching here. */
export function AppText({
  variant = 'body', color = 'textPrimary', align, tabular, bold, style, ...rest
}: AppTextProps) {
  const theme = useTheme();
  const v = theme.typography[variant];
  return (
    <Text
      {...rest}
      style={[
        { color: theme.colors[color], fontSize: Math.round(v.fontSize * theme.fontScale), lineHeight: Math.round(v.lineHeight * theme.fontScale) },
        bold ? styles.bold : { fontWeight: v.fontWeight },
        align ? { textAlign: align } : null,
        tabular ? { fontVariant: ['tabular-nums'] } : null,
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({ bold: { fontWeight: '700' } });
