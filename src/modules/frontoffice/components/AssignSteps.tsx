import React from 'react';
import { Pressable, View } from 'react-native';
import { AppText, Icon, IconName } from '@/components/atoms';
import { makeStyles, useTheme } from '@/core/theme';

const useStyles = makeStyles(t => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.md, borderRadius: 20, padding: t.spacing.md, borderWidth: 1, ...t.elevation.card },
  badge: { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1, minWidth: 60 },
}));

/** One question of the Assign work flow: icon, what it asks, the chosen answer (or "Choose"), a tick when done. */
export function StepCard({ n, icon, label, value, sub, placeholder, disabled, onPress }: {
  n: number; icon: IconName; label: string; value?: string; sub?: string; placeholder: string; disabled?: boolean; onPress: () => void;
}) {
  const s = useStyles();
  const c = useTheme().colors;
  const done = !!value;
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={`${label}: ${value ?? placeholder}`} disabled={disabled} onPress={onPress}
      style={[s.row, { backgroundColor: c.surface, borderColor: done ? c.success : c.border, opacity: disabled ? 0.5 : 1 }]}>
      <View style={[s.badge, { backgroundColor: done ? c.successBg : c.infoBg }]}><Icon name={icon} size={24} color={done ? 'success' : 'primary'} /></View>
      <View style={s.grow}>
        <AppText variant="caption" color="textSecondary">{n}. {label}</AppText>
        <AppText variant="h3" bold={done} color={done ? 'textPrimary' : 'textSecondary'} numberOfLines={1}>{value ?? placeholder}</AppText>
        {sub ? <AppText variant="caption" color="textSecondary" numberOfLines={1}>{sub}</AppText> : null}
      </View>
      <Icon name={done ? 'check-circle' : 'chevron-right'} size={done ? 24 : 22} color={done ? 'success' : 'textSecondary'} />
    </Pressable>
  );
}
