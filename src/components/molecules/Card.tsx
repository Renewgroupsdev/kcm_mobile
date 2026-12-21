import React, { PropsWithChildren } from 'react';
import { Pressable, StyleProp, View, ViewStyle } from 'react-native';
import { makeStyles } from '@/core/theme';

export interface CardProps extends PropsWithChildren {
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  /** Remove inner padding (for lists inside cards). */
  flush?: boolean;
}

const useStyles = makeStyles(t => ({
  card: { backgroundColor: t.colors.surface, borderRadius: t.radius.lg, padding: t.spacing.lg, ...t.elevation.card },
  flush: { padding: 0, overflow: 'hidden' },
  pressed: { opacity: 0.9 },
}));

/** Surface card. Pressable when onPress is given. */
export function Card({ children, onPress, style, accessibilityLabel, flush }: CardProps) {
  const s = useStyles();
  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        style={({ pressed }) => [s.card, flush && s.flush, pressed && s.pressed, style]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[s.card, flush && s.flush, style]}>{children}</View>;
}
