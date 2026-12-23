import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AmountText, AppText, Badge, Button, Icon } from '@/components/atoms';
import { ProgressBar } from '@/components/atoms/ProgressBar';
import { BottomSheet, Card, EmptyState, ErrorState, LoadingState, PhotoViewer } from '@/components/molecules';
import { makeStyles, useTheme } from '@/core/theme';
import { formatDate, formatDateTime } from '@/core/utils/date';
import { VehicleSiteRow } from '@/domain/models/history';
import { Period } from '../services/periods';
import { useVehicleSitesViewModel } from '../viewmodels/useVehicleViewModels';
import { ChipStrip } from './HistoryParts';
import { FilterSheet } from './VehicleParts';

const useStyles = makeStyles(t => ({
  gap: { gap: t.spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.md },
  top: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm },
  grow: { flex: 1, minWidth: 60 },
  filterBtn: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  badge: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: t.spacing.sm },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  foot: { flexDirection: 'row', justifyContent: 'space-between', marginTop: t.spacing.md, paddingTop: t.spacing.md, borderTopWidth: 1 },
  log: { borderRadius: 16, padding: t.spacing.md, marginBottom: t.spacing.sm, gap: 4 },
  split: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
}));

function SiteCard({ r, onPress }: { r: VehicleSiteRow; onPress: () => void }) {
  const s = useStyles();
  const { t } = useTranslation();
  const c = useTheme().colors;
  const share = r.allocatedHours ? r.actualHours / r.allocatedHours : 0;
  return (
    <Card onPress={onPress} accessibilityLabel={r.siteName}>
      <View style={s.row}>
        <View style={[s.badge, { backgroundColor: c.infoBg }]}><Icon name="office-building-marker-outline" size={24} color="info" /></View>
        <View style={s.grow}>
          <AppText variant="h3" numberOfLines={1}>{r.siteName}</AppText>
          <AppText variant="caption" color="textSecondary" numberOfLines={1}>{r.customerName}</AppText>
        </View>
        {r.workOrderNo ? <Badge label={r.workOrderNo} tone="neutral" /> : null}
      </View>
      <AppText variant="caption" color="textMuted" style={{ marginTop: 8 }}>{formatDate(r.from)} – {formatDate(r.to)}</AppText>
      <View style={{ height: 8 }} />
      <ProgressBar value={Math.min(1, share)} height={8} tone={r.overtimeHours > 0 ? 'warn' : 'default'} />
      <View style={s.chips}>
        <View style={[s.chip, { backgroundColor: c.successBg }]}><Icon name="calendar-check" size={14} color="success" /><AppText variant="caption" bold>{t('vehicle.daysShort', { count: r.daysWorked })}</AppText></View>
        <View style={[s.chip, { backgroundColor: c.infoBg }]}><Icon name="clock-outline" size={14} color="info" /><AppText variant="caption" bold>{t('vehicle.hoursOf', { actual: r.actualHours, alloc: r.allocatedHours })}</AppText></View>
        {r.overtimeHours > 0 ? <View style={[s.chip, { backgroundColor: c.warningBg }]}><Icon name="clock-alert-outline" size={14} color="warning" /><AppText variant="caption" bold>{t('vehicle.otShort', { count: r.overtimeHours })}</AppText></View> : null}
        {r.operatorName ? <View style={[s.chip, { backgroundColor: c.surfaceAlt }]}><Icon name="account-outline" size={14} color="textSecondary" /><AppText variant="caption">{r.operatorName}</AppText></View> : null}
      </View>
      {r.billed !== undefined ? (
        <View style={[s.foot, { borderTopColor: c.border }]}>
          <View><AppText variant="caption" color="textSecondary">{t('vehicle.billed')}</AppText><AmountText paise={r.billed} sensitive bold /></View>
          <View><AppText variant="caption" color="textSecondary" style={{ textAlign: 'right' }}>{t('vehicle.pendingAmt')}</AppText><AmountText paise={r.pending ?? 0} sensitive bold color={(r.pending ?? 0) > 0 ? 'danger' : 'success'} /></View>
        </View>
      ) : null}
    </Card>
  );
}

/** Sites the vehicle worked at: period chips + one filter button (customer / site), a card per visit (tap: day logs). */
export function SitesTab({ id }: { id: string }) {
  const s = useStyles();
  const { t } = useTranslation();
  const c = useTheme().colors;
  const vm = useVehicleSitesViewModel(id);
  const active = [vm.customerId, vm.siteId].filter(Boolean).length;
  return (
    <View style={s.gap}>
      <View style={s.top}>
        <View style={s.grow}><ChipStrip allLabel={t('period.ALL')} value={vm.period === 'ALL' ? undefined : vm.period} onChange={p => vm.setPeriod((p ?? 'ALL') as Period)} options={vm.periods.filter(p => p !== 'ALL').map(p => ({ key: p, label: t(`period.${p}`) }))} /></View>
        <Pressable accessibilityRole="button" accessibilityLabel={t('vehicle.filters')} onPress={() => vm.setFilterSheet(true)} style={[s.filterBtn, { backgroundColor: active ? c.primary : c.surface, borderColor: active ? c.primary : c.border }]}>
          <Icon name="tune-variant" size={22} color={active ? 'primaryContrast' : 'primary'} />
        </Pressable>
      </View>
      {vm.loading ? <LoadingState /> : vm.error ? <ErrorState onRetry={vm.refetch} /> : !vm.data?.rows.length ? <EmptyState icon="map-marker-off" title={t('vehicle.noSites')} /> : vm.data.rows.map(r => <SiteCard key={`${r.siteId}-${r.from}`} r={r} onPress={() => vm.pick(r)} />)}
      {vm.hasMore ? <Button title={t('vehicle.loadMore')} variant="secondary" onPress={vm.more} fullWidth /> : null}

      <FilterSheet
        visible={vm.filterSheet} onClose={() => vm.setFilterSheet(false)} count={vm.data?.total ?? 0} onClear={() => { vm.setCustomerId(undefined); vm.setSiteId(undefined); }}
        groups={[
          { title: t('vehicle.filterCustomer'), value: vm.customerId, onChange: vm.setCustomerId, allLabel: t('vehicle.allCustomers'), options: (vm.data?.customers ?? []).map(x => ({ key: x.id, label: x.name })) },
          { title: t('vehicle.filterSite'), value: vm.siteId, onChange: vm.setSiteId, allLabel: t('vehicle.allSites'), options: (vm.data?.sites ?? []).map(x => ({ key: x.id, label: x.name })) },
        ]}
      />

      <BottomSheet visible={!!vm.picked} onClose={vm.closePick} title={vm.picked ? vm.picked.siteName : ''}>
        <ScrollView style={{ maxHeight: 440 }}>
          {vm.logsLoading ? <LoadingState /> : vm.logs.length === 0 ? <AppText color="textSecondary">{t('vehicle.noLogs')}</AppText> : vm.logs.map(l => (
            <View key={l.id} style={[s.log, { backgroundColor: c.surfaceAlt }]}>
              <View style={s.split}>
                <AppText bold>{formatDate(l.date)}</AppText>
                <View style={s.top}>
                  <Badge label={`${l.actualHours ?? 0} h`} tone="info" />
                  {(l.overtimeHours ?? 0) > 0 ? <Badge label={t('vehicle.otShort', { count: l.overtimeHours ?? 0 })} tone="warning" /> : null}
                </View>
              </View>
              <AppText variant="caption" color="textSecondary">{formatDateTime(l.start)}{l.end ? ` → ${formatDateTime(l.end)}` : ''}</AppText>
              {l.outsideSite ? <Badge label={t('vehicle.outsideSite')} tone="warning" /> : null}
              {l.remark ? <AppText variant="caption" color="textSecondary">{l.remark}</AppText> : null}
              <View style={s.top}>
                {l.startPhoto ? <Pressable onPress={() => vm.openViewer(l.startPhoto?.uri)} style={s.top}><Icon name="camera" size={16} color="accent" /><AppText variant="caption" color="accent">{t('vehicle.startPhoto')}</AppText></Pressable> : null}
                {l.endPhoto ? <Pressable onPress={() => vm.openViewer(l.endPhoto?.uri)} style={s.top}><Icon name="camera" size={16} color="accent" /><AppText variant="caption" color="accent">{t('vehicle.endPhoto')}</AppText></Pressable> : null}
              </View>
            </View>
          ))}
        </ScrollView>
      </BottomSheet>
      <PhotoViewer uri={vm.viewer ?? ''} visible={!!vm.viewer} onClose={() => vm.openViewer(undefined)} />
    </View>
  );
}
