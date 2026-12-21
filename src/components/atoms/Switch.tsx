import React from 'react';
import { Switch as RNSwitch } from 'react-native';
import { useTheme } from '@/core/theme';

export interface SwitchProps {
  value: boolean;
  onValueChange: (v: boolean) => void;
  disabled?: boolean;
  accessibilityLabel?: string;
}

/** Themed switch. */
export function Switch({ value, onValueChange, disabled, accessibilityLabel }: SwitchProps) {
  const c = useTheme().colors;
  return (
    <RNSwitch
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      accessibilityLabel={accessibilityLabel}
      trackColor={{ false: c.border, true: c.primaryLight }}
      thumbColor={c.white}
    />
  );
}
