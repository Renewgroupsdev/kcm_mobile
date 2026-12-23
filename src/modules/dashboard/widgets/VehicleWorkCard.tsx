import React from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Icon, IconName, ProgressBar } from '@/components/atoms';
import { Card } from '@/components/molecules';
import { navigateTo, SCREEN } from '@/core/navigation';
import { makeStyles, useTheme } from '@/core/theme';
import { WorkSummary } from '@/domain/models';
import { TYPE_ICON } from '@/modules/accounts/components/VehicleParts';

const useStyles = makeStyles(t => ({
  head: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm, marginBottom: t.spacing.sm },
  grow: { flex: 1, minWidth: 60 },
  more: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: t.spacing.sm, borderTopWidth: 1 },
  add: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', ...t.elevation.fab },
  row: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.md, paddingVertical: t.spacing.sm, borderTopWidth: 1 },
  badge: { width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, minWidth: 60, gap: 3 },
  tons: { alignItems: 'flex-end', minWidth: 48 },
  stats: { flexDirection: 'row', gap: t.spacing.sm, marginTop: t.spacing.sm },
  tile: { flex: 1, borderRadius: 18, padding: t.spacing.md, gap: 2 },
  tileHead: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  tileLabel: { flex: 1 },
  empty: { paddingVertical: t.spacing.md },
}));

/** 1250.5 -> 1.3k so big totals never break the layout. */
const fmt = (n: number): string => (n >= 1000 ? `${Math.round(n / 100) / 10}k` : String(n));

function Tile({ icon, label, value, tint, fg, onPress }: { icon: IconName; label: string; value: string; tint: string; fg: string; onPress?: () => void }) {
  const s = useStyles();
  return (
    <Pressable style={[s.tile, { backgroundColor: tint }]} disabled={!onPress} onPress={onPress} accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={`${label}: ${value}`}>
      <View style={s.tileHead}><Icon name={icon} size={14} color={fg} /><AppText variant="caption" color="textSecondary" numberOfLines={1} style={s.tileLabel}>{label}</AppText></View>
      <AppText variant="h3" bold tabular style={{ color: fg }} numberOfLines={1}>{value}</AppText>
    </Pressable>
  );
}

/** Front-office home: a live board of the vehicles working now (where, who, tons today with a bar), then colour tiles for today / week / planned. */
export function VehicleWorkCard({ data }: { data: WorkSummary }) {
  const s = useStyles();
  const { t } = useTranslation();
  const c = useTheme().colors;
  const max = Math.max(1, ...data.board.map(v => v.todayTons));
  const unit = t('lift.tonUnit');
  return (
    <Card>
      <View style={s.head}>
        <Pressable style={s.grow} onPress={() => navigateTo(SCREEN.vehicles)} accessibilityRole="button" accessibilityLabel={t('dash.vehicleWork')}>
          <AppText variant="h3">{t('dash.vehicleWork')} ›</AppText>
          <AppText variant="caption" color="textSecondary">{t('dash.vehiclesWorking', { working: data.fleet.working, total: data.fleet.total })}</AppText>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={t('lift.add')} onPress={() => navigateTo(SCREEN.liftAdd)} style={[s.add, { backgroundColor: c.accent }]}>
          <Icon name="plus" size={24} color="white" />
        </Pressable>
      </View>

      {data.board.length === 0 ? <AppText color="textSecondary" style={s.empty}>{t('dash.nobodyWorking')}</AppText> : data.board.map(v => {
        const lifted = v.todayTons > 0;
        return (
          <Pressable key={v.vehicleId} accessibilityRole="button" accessibilityLabel={v.name} onPress={() => navigateTo(SCREEN.vehicleHistory, { id: v.vehicleId, tab: 'lifts' })} style={[s.row, { borderTopColor: c.border }]}>
            <View style={[s.badge, { backgroundColor: lifted ? c.successBg : c.infoBg }]}><Icon name={TYPE_ICON[v.type] ?? 'truck'} size={24} color={lifted ? 'success' : 'primary'} /></View>
            <View style={s.info}>
              <AppText bold numberOfLines={1}>{v.name}</AppText>
              <AppText variant="caption" color="textSecondary" numberOfLines={1}>{[v.siteName, v.operatorName].filter(Boolean).join(' · ') || '—'}</AppText>
              <ProgressBar value={v.todayTons / max} />
            </View>
            <View style={s.tons}>
              <AppText variant="h2" bold tabular color={lifted ? 'textPrimary' : 'textMuted'}>{v.todayTons ? fmt(v.todayTons) : '—'}</AppText>
              <AppText variant="caption" color="textSecondary">{unit}</AppText>
            </View>
          </Pressable>
        );
      })}

      {data.fleet.working > data.board.length ? (
        <Pressable style={[s.more, { borderTopColor: c.border }]} accessibilityRole="button" onPress={() => navigateTo(SCREEN.vehicles)}>
          <AppText variant="bodySmall" bold color="primary">{t('dash.viewAllWorking', { count: data.fleet.working - data.board.length })} ›</AppText>
        </Pressable>
      ) : null}

      <View style={s.stats}>
        <Tile icon="weight" label={t('dash.liftToday')} value={`${fmt(data.today.tons)} ${unit}`} tint={c.warningBg} fg={c.warning} />
        <Tile icon="chart-line" label={t('dash.liftWeek')} value={`${fmt(data.week.tons)} ${unit}`} tint={c.infoBg} fg={c.primary} />
        <Tile icon="clipboard-text-clock-outline" label={t('dash.plannedToday')} value={t('dash.jobsCount', { count: data.plannedToday })} tint={c.successBg} fg={c.success} onPress={() => navigateTo(SCREEN.workAssignments)} />
      </View>
    </Card>
  );
}
