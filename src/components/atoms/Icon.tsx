import React, { ComponentProps } from 'react';
import { MaterialDesignIcons } from '@react-native-vector-icons/material-design-icons/static';
import { ColorTokens } from '@/core/theme/tokens';
import { useTheme } from '@/core/theme';

export type IconName = ComponentProps<typeof MaterialDesignIcons>['name'];

export interface IconProps {
  name: IconName;
  size?: number;
  /** A colour token key, or an already-resolved theme colour string. */
  color?: keyof ColorTokens | (string & {});
}

/** Material Design icon (decorative; give the parent control an accessibilityLabel). */
export function Icon({ name, size = 22, color = 'textPrimary' }: IconProps) {
  const theme = useTheme();
  const resolved = (theme.colors as Record<string, string>)[color] ?? color;
  return <MaterialDesignIcons name={name} size={size} color={resolved} accessible={false} />;
}
