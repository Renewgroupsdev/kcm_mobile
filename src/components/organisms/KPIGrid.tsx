import React from 'react';
import { View } from 'react-native';
import { makeStyles } from '@/core/theme';
import { StatCard, StatCardProps } from '../molecules/StatCard';

const useStyles = makeStyles(t => ({
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -t.spacing.xs },
  cell: { width: '50%', padding: t.spacing.xs },
}));

/** 2-column grid of StatCards. */
export function KPIGrid({ items }: { items: StatCardProps[] }) {
  const s = useStyles();
  return (
    <View style={s.grid}>
      {items.map(it => (
        <View key={it.title} style={s.cell}><StatCard {...it} /></View>
      ))}
    </View>
  );
}
