import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Chip, Icon, StatusPill } from '@/components/atoms';
import { IconName } from '@/components/atoms/Icon';
import { BottomSheet, Card } from '@/components/molecules';
import { Button } from '@/components/atoms';
import { makeStyles, useTheme } from '@/core/theme';
import { VehicleSearchItem } from '@/domain/models/history';

export const TYPE_ICON: Record<string, IconName> = { CRANE: 'crane', TRUCK: 'truck', POCLAIN: 'excavator', JCB: 'excavator', OTHER: 'car-wrench' };

const useStyles = makeStyles(t => ({
  tiles: { gap: t.spacing.sm, paddingVertical: t.spacing.xs },
  tile: { minWidth: 88, borderRadius: 18, paddingVertical: t.spacing.sm, paddingHorizontal: t.spacing.md, borderWidth: 1.5, gap: 2 },
  top: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.md },
  icon: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1, minWidth: 60 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: t.spacing.sm },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: t.spacing.md, paddingTop: t.spacing.md, borderTopWidth: 1 },
  mini: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  fuel: { width: 40, height: 6, borderRadius: 3, overflow: 'hidden' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  group: { gap: t.spacing.sm, marginBottom: t.spacing.md },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', rowGap: t.spacing.sm },
  actions: { flexDirection: 'row', gap: t.spacing.md, marginTop: t.spacing.sm, paddingBottom: t.spacing.md },
}));

export interface StatusCount { key?: string; label: string; count: number }

/** Fleet summary: one tappable tile per status with its count ("All" first). */
export function StatusTiles({ items, value, onChange }: { items: StatusCount[]; value?: string; onChange: (k?: string) => void }) {
  const s = useStyles();
  const c = useTheme().colors;
  const tone = (k?: string) => (!k ? c.primary : k === 'WORKING' ? c.success : k === 'IDLE' ? c.info : k === 'REPAIR' ? c.warning : c.textMuted);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.tiles}>
      {items.map(x => {
        const on = value === x.key || (!value && !x.key);
        const fg = tone(x.key);
        return (
          <Pressable key={x.key ?? 'all'} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onChange(x.key)} style={[s.tile, { backgroundColor: on ? fg : c.surface, borderColor: on ? fg : c.border }]}>
            <AppText variant="h2" bold tabular style={{ color: on ? c.primaryContrast : fg }}>{x.count}</AppText>
            <AppText variant="caption" bold style={{ color: on ? c.primaryContrast : c.textSecondary }} numberOfLines={1}>{x.label}</AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/** One vehicle: type icon, name + reg no, status, where it works, and a footer with operator, engine and fuel. */
export function VehicleCard({ v, onPress }: { v: VehicleSearchItem; onPress: () => void }) {
  const s = useStyles();
  const { t } = useTranslation();
  const c = useTheme().colors;
  const tint = v.status === 'WORKING' ? c.successBg : v.status === 'IDLE' ? c.infoBg : v.status === 'REPAIR' ? c.warningBg : c.surfaceAlt;
  const fg = v.status === 'WORKING' ? 'success' : v.status === 'IDLE' ? 'info' : v.status === 'REPAIR' ? 'warning' : 'textMuted';
  const where = [v.siteName, v.customerName].filter(Boolean).join(' · ');
  const fuel = v.fuelPercent;
  return (
    <Card onPress={onPress} accessibilityLabel={v.name}>
      <View style={s.top}>
        <View style={[s.icon, { backgroundColor: tint }]}><Icon name={TYPE_ICON[v.type] ?? 'truck'} size={28} color={fg} /></View>
        <View style={s.grow}>
          <AppText variant="h3" numberOfLines={1}>{v.name}</AppText>
          <AppText variant="caption" color="textSecondary" numberOfLines={1}>{v.regNo ?? t('vehicle.notRegistered', { chassis: v.chassisNo.slice(-4) })}</AppText>
        </View>
        <StatusPill status={v.status} label={t(`vehicle.status.${v.status}`)} />
      </View>
      <View style={s.line}>
        <Icon name="map-marker-outline" size={16} color="textMuted" />
        <AppText variant="caption" color="textSecondary" numberOfLines={1} style={s.grow}>{where || t('vehicle.unassigned')}</AppText>
      </View>
      <View style={[s.foot, { borderTopColor: c.border }]}>
        <View style={s.mini}>
          <Icon name="account-outline" size={16} color="textSecondary" />
          <AppText variant="caption" bold={!!v.operatorName} color={v.operatorName ? 'textPrimary' : 'textMuted'}>{v.operatorName ?? t('vehicle.noOperator')}</AppText>
        </View>
        {v.engineOn !== undefined ? (
          <View style={s.mini}>
            <View style={[s.dot, { backgroundColor: v.engineOn ? c.success : c.textMuted }]} />
            <AppText variant="caption" color="textSecondary">{t(v.engineOn ? 'vehicle.engineOn' : 'vehicle.engineOff')}</AppText>
          </View>
        ) : null}
        {fuel !== undefined ? (
          <View style={s.mini}>
            <Icon name="gas-station" size={16} color={fuel < 20 ? 'danger' : 'textSecondary'} />
            <View style={[s.fuel, { backgroundColor: c.border }]}><View style={{ width: `${Math.min(100, fuel)}%`, height: 6, backgroundColor: fuel < 20 ? c.danger : c.success }} /></View>
            <AppText variant="caption" bold color={fuel < 20 ? 'danger' : 'textSecondary'}>{fuel}%</AppText>
          </View>
        ) : null}
      </View>
    </Card>
  );
}

export interface FilterGroup { title: string; value?: string; onChange: (k?: string) => void; options: { key: string; label: string }[]; allLabel: string }

/** All the less-used filters (type, site, customer) in one sheet. Changes apply at once. */
export function FilterSheet({ visible, onClose, groups, count, onClear }: { visible: boolean; onClose: () => void; groups: FilterGroup[]; count: number; onClear: () => void }) {
  const s = useStyles();
  const { t } = useTranslation();
  return (
    <BottomSheet visible={visible} onClose={onClose} title={t('vehicle.filters')}>
      <ScrollView style={{ maxHeight: 420 }}>
        {groups.map(g => (
          <View key={g.title} style={s.group}>
            <AppText variant="bodySmall" bold color="textSecondary">{g.title}</AppText>
            <View style={s.wrap}>
              <Chip label={g.allLabel} selected={!g.value} onPress={() => g.onChange(undefined)} />
              {g.options.map(o => <Chip key={o.key} label={o.label} selected={g.value === o.key} onPress={() => g.onChange(o.key)} />)}
            </View>
          </View>
        ))}
      </ScrollView>
      <View style={s.actions}>
        <View style={s.grow}><Button title={t('vehicle.clearFilters')} variant="outline" onPress={onClear} fullWidth /></View>
        <View style={s.grow}><Button title={t('vehicle.showCount', { count })} onPress={onClose} fullWidth /></View>
      </View>
    </BottomSheet>
  );
}
