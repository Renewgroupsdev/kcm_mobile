import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Badge, Button, Icon } from '@/components/atoms';
import { Card, EmptyState, ErrorState, LoadingState } from '@/components/molecules';
import { makeStyles, useTheme } from '@/core/theme';
import { formatDate } from '@/core/utils/date';
import { Period } from '../services/periods';
import { useVehicleLiftsViewModel } from '../viewmodels/useLiftViewModels';
import { ChipStrip } from './HistoryParts';

const useStyles = makeStyles(t => ({
  gap: { gap: t.spacing.md },
  hero: { borderRadius: 24, padding: t.spacing.lg, gap: t.spacing.md, ...t.elevation.card },
  stats: { flexDirection: 'row', gap: t.spacing.sm },
  stat: { flex: 1, borderRadius: 16, paddingVertical: t.spacing.sm, paddingHorizontal: t.spacing.md, backgroundColor: 'rgba(255,255,255,0.16)', gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.md },
  grow: { flex: 1, minWidth: 60 },
  badge: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  tons: { alignItems: 'flex-end' },
  meta: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: t.spacing.sm },
}));

/** "Lift record" tab: total tons in the period, then one card per day's record. */
export function LiftsTab({ id }: { id: string }) {
  const s = useStyles();
  const { t } = useTranslation();
  const c = useTheme().colors;
  const vm = useVehicleLiftsViewModel(id);
  const soft = { color: 'rgba(255,255,255,0.8)' };
  const d = vm.data;
  return (
    <View style={s.gap}>
      <ChipStrip allLabel={t('period.ALL')} value={vm.period === 'ALL' ? undefined : vm.period} onChange={p => vm.setPeriod((p ?? 'ALL') as Period)} options={vm.periods.filter(p => p !== 'ALL').map(p => ({ key: p, label: t(`period.${p}`) }))} />
      {vm.canAdd ? <Button title={t('lift.add')} leftIcon="plus" onPress={vm.add} fullWidth /> : null}
      {vm.loading ? <LoadingState /> : vm.error || !d ? <ErrorState onRetry={vm.refetch} /> : (
        <>
          <View style={[s.hero, { backgroundColor: c.primary }]}>
            <View>
              <AppText variant="bodySmall" style={soft}>{t('lift.totalTons')}</AppText>
              <AppText variant="display" bold color="primaryContrast">{d.totalTons} <AppText variant="h3" style={soft}>{t('lift.tonUnit')}</AppText></AppText>
            </View>
            <View style={s.stats}>
              <View style={s.stat}><AppText variant="caption" style={soft}>{t('lift.days')}</AppText><AppText bold color="primaryContrast">{d.days}</AppText></View>
              <View style={s.stat}><AppText variant="caption" style={soft}>{t('lift.liftsCount')}</AppText><AppText bold color="primaryContrast">{d.totalLifts}</AppText></View>
              <View style={s.stat}><AppText variant="caption" style={soft}>{t('lift.avgPerDay')}</AppText><AppText bold color="primaryContrast">{d.days ? Math.round((d.totalTons / d.days) * 10) / 10 : 0}</AppText></View>
            </View>
          </View>
          {d.rows.length === 0 ? <EmptyState icon="crane" title={t('lift.none')} /> : d.rows.map(l => (
            <Card key={l.id}>
              <View style={s.row}>
                <View style={[s.badge, { backgroundColor: c.warningBg }]}><Icon name="weight" size={24} color="warning" /></View>
                <View style={s.grow}>
                  <AppText variant="h3" numberOfLines={1}>{l.load}</AppText>
                  <AppText variant="caption" color="textSecondary">{formatDate(l.date)}</AppText>
                </View>
                <View style={s.tons}>
                  <AppText variant="h2" bold>{l.tons}</AppText>
                  <AppText variant="caption" color="textSecondary">{t('lift.tonUnit')}</AppText>
                </View>
              </View>
              <View style={s.meta}>
                {l.lifts ? <Badge label={t('lift.liftsOf', { count: l.lifts })} tone="info" /> : null}
                {l.siteName ? <Badge label={l.siteName} tone="neutral" /> : null}
                {l.operatorName ? <Badge label={l.operatorName} tone="neutral" /> : null}
              </View>
              {l.remark ? <AppText variant="caption" color="textSecondary" style={{ marginTop: 6 }}>{l.remark}</AppText> : null}
            </Card>
          ))}
        </>
      )}
    </View>
  );
}
