import React from 'react';
import { Pressable } from 'react-native';
import { makeStyles } from '@/core/theme';
import { ColorTokens } from '@/core/theme/tokens';
import { Icon, IconName } from './Icon';

export interface IconButtonProps {
  icon: IconName;
  onPress?: () => void;
  /** Required: icon-only buttons need a label for screen readers. */
  accessibilityLabel: string;
  color?: keyof ColorTokens;
  size?: number;
  disabled?: boolean;
}

const useStyles = makeStyles(t => ({
  box: { width: t.touch.minTouch, height: t.touch.minTouch, alignItems: 'center', justifyContent: 'center', borderRadius: t.radius.pill },
  pressed: { backgroundColor: t.colors.surfaceAlt },
}));

/** 48dp round icon button. */
export function IconButton({ icon, onPress, accessibilityLabel, color = 'textPrimary', size = 24, disabled }: IconButtonProps) {
  const s = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [s.box, pressed && s.pressed]}>
      <Icon name={icon} size={size} color={disabled ? 'disabledText' : color} />
    </Pressable>
  );
}
