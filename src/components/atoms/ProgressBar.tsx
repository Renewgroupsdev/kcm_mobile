import React from 'react';
import { View } from 'react-native';
import { makeStyles, useTheme } from '@/core/theme';

const useStyles = makeStyles(t => ({
  track: { backgroundColor: t.colors.surfaceAlt, overflow: 'hidden' },
}));

/** value 0..1. `tone`: default accent, warn = amber, danger = red. */
export function ProgressBar({ value, height = 8, tone = 'default' }: { value: number; height?: number; tone?: 'default' | 'warn' | 'danger' }) {
  const s = useStyles();
  const c = useTheme().colors;
  const pct = Math.max(0, Math.min(1, value)) * 100;
  const fill = tone === 'danger' ? c.danger : tone === 'warn' ? c.warning : c.accent;
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct) }}
      style={[s.track, { height, borderRadius: height / 2 }]}>
      <View style={{ width: `${pct}%`, height, backgroundColor: fill }} />
    </View>
  );
}
