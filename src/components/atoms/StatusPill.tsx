import React from 'react';
import { View } from 'react-native';
import { makeStyles, useTheme } from '@/core/theme';
import { statusColors } from '@/core/theme/theme';
import { AppText } from './AppText';

export interface StatusPillProps {
  /** Status code, e.g. APPROVED. Colour comes from theme.statusMap. */
  status: string;
  /** Already-translated label. Defaults to the raw status. */
  label?: string;
}

const useStyles = makeStyles(t => ({
  pill: { paddingHorizontal: t.spacing.md, paddingVertical: 4, borderRadius: t.radius.pill, alignSelf: 'flex-start' },
}));

/** Coloured status chip. */
export function StatusPill({ status, label }: StatusPillProps) {
  const s = useStyles();
  const { fg, bg } = statusColors(useTheme(), status);
  return (
    <View style={[s.pill, { backgroundColor: bg }]}>
      <AppText variant="caption" bold style={{ color: fg }}>{label ?? status}</AppText>
    </View>
  );
}
