import React from 'react';
import { ScrollView, View } from 'react-native';
import { AppText, Chip } from '@/components/atoms';
import { makeStyles } from '@/core/theme';

const useStyles = makeStyles(t => ({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm },
  kpi: { flexBasis: '47%', flexGrow: 1, backgroundColor: t.colors.surfaceAlt, borderRadius: t.radius.md, padding: t.spacing.md },
  chips: { paddingVertical: t.spacing.xs },
}));

/** Small KPI tile (label + value node). */
export function Kpi({ label, children }: { label: string; children: React.ReactNode }) {
  const s = useStyles();
  return (
    <View style={s.kpi}>
      <AppText variant="caption" color="textSecondary">{label}</AppText>
      {children}
    </View>
  );
}

export function KpiRow({ children }: { children: React.ReactNode }) {
  return <View style={useStyles().row}>{children}</View>;
}

/** Horizontal single-select chip strip; `value` undefined = "all". */
export function ChipStrip({ options, value, onChange, allLabel }: { options: { key: string; label: string }[]; value?: string; onChange: (k?: string) => void; allLabel?: string }) {
  const s = useStyles();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
      {allLabel ? <Chip label={allLabel} selected={!value} onPress={() => onChange(undefined)} /> : null}
      {options.map(o => <Chip key={o.key} label={o.label} selected={value === o.key} onPress={() => onChange(o.key)} />)}
    </ScrollView>
  );
}
