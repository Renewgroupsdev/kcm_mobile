import React from 'react';
import { View } from 'react-native';
import { makeStyles, useTheme } from '@/core/theme';
import { AppText } from '../atoms/AppText';
import { Icon, IconName } from '../atoms/Icon';
import { Card } from './Card';

export interface StatCardProps {
  title: string;
  value: string;
  /** e.g. "+12%". Sign decides the colour unless deltaTone is set. */
  delta?: string;
  deltaTone?: 'good' | 'bad' | 'neutral';
  icon?: IconName;
}

const useStyles = makeStyles(t => ({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: t.spacing.sm },
  badge: { width: 36, height: 36, borderRadius: t.radius.md, backgroundColor: t.colors.infoBg, alignItems: 'center', justifyContent: 'center' },
}));

/** KPI tile. */
export function StatCard({ title, value, delta, deltaTone, icon }: StatCardProps) {
  const s = useStyles();
  const c = useTheme().colors;
  const tone = deltaTone ?? (delta?.startsWith('-') ? 'bad' : delta ? 'good' : 'neutral');
  const color = tone === 'good' ? c.success : tone === 'bad' ? c.danger : c.textSecondary;
  return (
    <Card>
      <View style={s.top}>
        <AppText variant="bodySmall" color="textSecondary">{title}</AppText>
        {icon ? <View style={s.badge}><Icon name={icon} color="primary" size={20} /></View> : null}
      </View>
      <AppText variant="h1" tabular>{value}</AppText>
      {delta ? <AppText variant="caption" bold style={{ color }}>{delta}</AppText> : null}
    </Card>
  );
}
