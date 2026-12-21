import React from 'react';
import { View } from 'react-native';
import { makeStyles } from '@/core/theme';

const useStyles = makeStyles(t => ({
  track: { backgroundColor: t.colors.surfaceAlt, overflow: 'hidden' },
  fill: { backgroundColor: t.colors.accent },
}));

/** value 0..1 */
export function ProgressBar({ value, height = 8 }: { value: number; height?: number }) {
  const s = useStyles();
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct) }}
      style={[s.track, { height, borderRadius: height / 2 }]}>
      <View style={[s.fill, { width: `${pct}%`, height }]} />
    </View>
  );
}
