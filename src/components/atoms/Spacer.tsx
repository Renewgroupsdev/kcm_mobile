import React from 'react';
import { View } from 'react-native';
import { useTheme } from '@/core/theme';
import { spacing } from '@/core/theme/tokens';

/** Vertical (default) or horizontal gap using spacing tokens. */
export function Spacer({ size = 'md', horizontal }: { size?: keyof typeof spacing; horizontal?: boolean }) {
  const t = useTheme();
  const v = t.spacing[size];
  return <View style={horizontal ? { width: v } : { height: v }} />;
}
