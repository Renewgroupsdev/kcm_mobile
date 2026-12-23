import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Icon, StatusPill } from '@/components/atoms';
import { makeStyles, useTheme } from '@/core/theme';
import { VehicleSearchItem } from '@/domain/models/history';
import { TYPE_ICON } from './VehicleParts';

const useStyles = makeStyles(t => ({
  hero: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.md, borderRadius: 24, padding: t.spacing.lg, ...t.elevation.card },
  icon: { width: 64, height: 64, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1, minWidth: 60, gap: 2 },
  tabs: { gap: t.spacing.lg, paddingHorizontal: t.spacing.xs },
  tab: { paddingVertical: t.spacing.sm, borderBottomWidth: 3 },
}));

/** Top of the vehicle screen: big type icon, name, reg no, type and status. */
export function VehicleHero({ v }: { v: VehicleSearchItem }) {
  const s = useStyles();
  const { t } = useTranslation();
  const c = useTheme().colors;
  const tint = v.status === 'WORKING' ? c.successBg : v.status === 'IDLE' ? c.infoBg : v.status === 'REPAIR' ? c.warningBg : c.surfaceAlt;
  const fg = v.status === 'WORKING' ? 'success' : v.status === 'IDLE' ? 'info' : v.status === 'REPAIR' ? 'warning' : 'textMuted';
  return (
    <View style={[s.hero, { backgroundColor: c.surface }]}>
      <View style={[s.icon, { backgroundColor: tint }]}><Icon name={TYPE_ICON[v.type] ?? 'truck'} size={34} color={fg} /></View>
      <View style={s.grow}>
        <AppText variant="h2" bold numberOfLines={1}>{v.name}</AppText>
        <AppText variant="bodySmall" color="textSecondary" numberOfLines={1}>{v.regNo ?? t('vehicle.notRegistered', { chassis: v.chassisNo.slice(-4) })}</AppText>
        <AppText variant="caption" color="textMuted">{t(`vehicle.type.${v.type}`)}</AppText>
      </View>
      <StatusPill status={v.status} label={t(`vehicle.status.${v.status}`)} />
    </View>
  );
}

/** Text tabs with an orange underline; scrolls sideways when there are many. */
export function UnderlineTabs({ tabs, active, onChange }: { tabs: { key: string; label: string }[]; active: string; onChange: (k: string) => void }) {
  const s = useStyles();
  const c = useTheme().colors;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.tabs}>
      {tabs.map(x => (
        <Pressable key={x.key} accessibilityRole="button" accessibilityState={{ selected: active === x.key }} onPress={() => onChange(x.key)} style={[s.tab, { borderBottomColor: active === x.key ? c.accent : 'transparent' }]}>
          <AppText bold={active === x.key} color={active === x.key ? 'textPrimary' : 'textMuted'}>{x.label}</AppText>
        </Pressable>
      ))}
    </ScrollView>
  );
}
