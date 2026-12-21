import React from 'react';
import { View } from 'react-native';
import { makeStyles, useTheme } from '@/core/theme';
import { AppText } from './AppText';

export type BadgeTone = 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export interface BadgeProps { label: string | number; tone?: BadgeTone }

const useStyles = makeStyles(t => ({
  box: { minWidth: 20, height: 20, paddingHorizontal: 6, borderRadius: t.radius.pill, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start' },
  text: { lineHeight: 14, includeFontPadding: false, textAlignVertical: 'center', textAlign: 'center' },
}));

/** Small count/label badge. */
export function Badge({ label, tone = 'primary' }: BadgeProps) {
  const s = useStyles();
  const c = useTheme().colors;
  const map = {
    primary: [c.primary, c.primaryContrast], success: [c.success, c.white], warning: [c.warning, c.white],
    danger: [c.danger, c.white], info: [c.info, c.white], neutral: [c.surfaceAlt, c.textSecondary],
  }[tone];
  return (
    <View style={[s.box, { backgroundColor: map[0] }]}>
      <AppText variant="caption" bold style={[s.text, { color: map[1] }]}>{String(label)}</AppText>
    </View>
  );
}
