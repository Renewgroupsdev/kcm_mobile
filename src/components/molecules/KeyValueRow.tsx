import React, { ReactNode } from 'react';
import { View } from 'react-native';
import { makeStyles } from '@/core/theme';
import { AppText } from '../atoms/AppText';

export interface KeyValueRowProps { label: string; value?: string | number; valueNode?: ReactNode }

const useStyles = makeStyles(t => ({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingVertical: t.spacing.sm },
  label: { flex: 1, paddingRight: t.spacing.md },
  value: { flex: 1.2, alignItems: 'flex-end' },
}));

/** Label left, value right. */
export function KeyValueRow({ label, value, valueNode }: KeyValueRowProps) {
  const s = useStyles();
  return (
    <View style={s.row}>
      <AppText variant="bodySmall" color="textSecondary" style={s.label}>{label}</AppText>
      <View style={s.value}>
        {valueNode ?? <AppText variant="body" bold align="right" tabular>{value ?? '—'}</AppText>}
      </View>
    </View>
  );
}
