import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AmountText, AppText, Badge, Button } from '@/components/atoms';
import { Card, EmptyState, ErrorState, KeyValueRow, LoadingState, SectionHeader } from '@/components/molecules';
import { ChartCard } from '@/components/organisms';
import { makeStyles } from '@/core/theme';
import { formatDate, formatDateTime } from '@/core/utils/date';
import { monthLabel } from '../services/format';
import { useVehicleExpensesViewModel, useVehicleFinanceViewModel, useVehicleServiceViewModel, useVehicleTrackingViewModel } from '../viewmodels/useVehicleViewModels';
import { Kpi, KpiRow } from './HistoryParts';

const useStyles = makeStyles(t => ({
  gap: { gap: t.spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
}));

export { OverviewTab } from './VehicleOverview';
export { SitesTab } from './VehicleSites';
export { LiftsTab } from './VehicleLifts';

export function ServiceTab({ id }: { id: string }) {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useVehicleServiceViewModel(id);
  if (vm.loading) {
    return <LoadingState />;
  }
  if (vm.error || !vm.data) {
    return <ErrorState onRetry={vm.refetch} />;
  }
  return (
    <View style={s.gap}>
      <SectionHeader title={t('vehicle.documents')} />
      {vm.data.documents.map(d => (
        <Card key={d.id}>
          <View style={s.row}><AppText variant="h3">{t(`vehicle.doc.${d.type}`)}</AppText><Badge label={d.daysLeft < 0 ? t('vehicle.expired') : `${d.daysLeft} ${t('vehicle.days')}`} tone={d.daysLeft < 30 ? 'danger' : 'success'} /></View>
          <AppText variant="caption" color="textSecondary">{formatDate(d.issueDate)} – {formatDate(d.expiryDate)}</AppText>
          {d.amount !== undefined ? <AmountText paise={d.amount} sensitive /> : null}
        </Card>
      ))}
      <SectionHeader title={t('vehicle.serviceHistory')} />
      {vm.data.service.length === 0 ? <AppText color="textSecondary">{t('vehicle.noService')}</AppText> : vm.data.service.map(r => (
        <Card key={r.id}>
          <AppText variant="h3">{r.description}</AppText>
          <AppText variant="caption" color="textSecondary">{formatDate(r.date)}{r.engineHours ? ` · ${r.engineHours} h` : ''}</AppText>
          {r.amount !== undefined ? <AmountText paise={r.amount} sensitive /> : null}
        </Card>
      ))}
      {vm.data.loans.length ? <SectionHeader title={t('vehicle.loans')} /> : null}
      {vm.data.loans.map(l => (
        <Card key={l.loan.id}>
          <AppText variant="h3">{l.loan.bank}</AppText>
          <AppText variant="caption" color="textSecondary">{l.loan.ratePercent}% · {l.loan.months} {t('vehicle.months')}</AppText>
          {l.emis.slice(0, 6).map(e => <KeyValueRow key={e.id} label={formatDate(e.dueDate)} value={t(`vehicle.emi.${e.status}`)} />)}
        </Card>
      ))}
    </View>
  );
}

export function ExpensesTab({ id }: { id: string }) {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useVehicleExpensesViewModel(id);
  if (vm.loading) {
    return <LoadingState />;
  }
  if (vm.error || !vm.data) {
    return <ErrorState onRetry={vm.refetch} />;
  }
  if (!vm.data.months.length) {
    return <EmptyState icon="receipt-text-outline" title={t('vehicle.noExpenses')} />;
  }
  return (
    <View style={s.gap}>
      {vm.data.months.map(m => (
        <Card key={m.month}>
          <View style={s.row}><AppText variant="h3">{monthLabel(m.month)}</AppText>{m.total !== undefined ? <AmountText paise={m.total} sensitive bold /> : null}</View>
          {m.items.map(i => (
            <View key={i.id} style={s.row}>
              <AppText variant="caption" style={{ flex: 1 }} numberOfLines={1}>{formatDate(i.date)} · {i.category} · {i.description}</AppText>
              {i.amount !== undefined ? <AmountText paise={i.amount} sensitive /> : null}
            </View>
          ))}
        </Card>
      ))}
    </View>
  );
}

export function TrackingTab({ id }: { id: string }) {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useVehicleTrackingViewModel(id);
  if (vm.loading) {
    return <LoadingState />;
  }
  if (vm.error || !vm.data) {
    return <ErrorState onRetry={vm.refetch} />;
  }
  const last = vm.data.last;
  return (
    <View style={s.gap}>
      <Card>
        <AppText variant="h3">{t('vehicle.lastLocation')}</AppText>
        {last ? (<>
          <KeyValueRow label={t('vehicle.lastSeen')} value={formatDateTime(last.at)} />
          <KeyValueRow label={t('vehicle.engine')} value={last.engineOn ? t('vehicle.on') : t('vehicle.off')} />
          <KeyValueRow label={t('vehicle.fuel')} value={`${last.fuelPercent}%`} />
        </>) : <AppText color="textSecondary">{t('vehicle.noGps')}</AppText>}
        <Button title={t('vehicle.openLive')} leftIcon="map-marker-radius" onPress={vm.openLive} fullWidth />
      </Card>
      {vm.data.alerts.length ? <SectionHeader title={t('track.alerts.title')} /> : null}
      {vm.data.alerts.map(a => (
        <Card key={a.id}>
          <AppText variant="h3">{t(`alertType.${a.type}`, { defaultValue: a.type })}</AppText>
          <AppText variant="caption" color="textSecondary">{formatDateTime(a.at)} · {t(`track.alert.seg.${a.status}`)}</AppText>
          {a.reason ? <AppText variant="bodySmall">{a.reason}{a.remark ? ` – ${a.remark}` : ''}</AppText> : null}
        </Card>
      ))}
      {vm.data.eways.length ? <SectionHeader title={t('vehicle.eways')} /> : null}
      {vm.data.eways.map(e => (
        <Card key={e.id}>
          <AppText variant="h3">{e.ewayBillNo}</AppText>
          <AppText variant="caption" color="textSecondary">{e.fromPlace} → {e.toPlace}</AppText>
          <Badge label={e.arrived ? t('vehicle.arrived') : t('vehicle.inTransit')} tone={e.arrived ? 'success' : 'warning'} />
        </Card>
      ))}
    </View>
  );
}

export function FinanceTab({ id }: { id: string }) {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useVehicleFinanceViewModel(id);
  const d = vm.data;
  return (
    <View style={s.gap}>
      <View style={s.nav}>
        <Button title="‹" variant="ghost" onPress={vm.prev} />
        <AppText variant="h3">{monthLabel(vm.month)}</AppText>
        <Button title="›" variant="ghost" onPress={vm.next} />
      </View>
      {vm.loading ? <LoadingState /> : vm.error || !d ? <ErrorState onRetry={vm.refetch} /> : (<>
        <KpiRow>
          <Kpi label={t('vehicle.income')}><AmountText paise={d.income} sensitive variant="h3" /></Kpi>
          <Kpi label={t('vehicle.expense')}><AmountText paise={d.expense} sensitive variant="h3" /></Kpi>
          <Kpi label={d.isLoss ? t('vehicle.loss') : t('vehicle.profit')}><AmountText paise={d.profit} sensitive variant="h3" color={d.isLoss ? 'danger' : 'success'} /></Kpi>
        </KpiRow>
        <Card>
          <AppText variant="h3">{t('vehicle.incomeRows')}</AppText>
          {d.incomeRows.map(r => <View key={r.category} style={s.row}><AppText variant="caption">{t(`ledger.cat.${r.category}`, { defaultValue: r.category })}</AppText><AmountText paise={r.amount} sensitive /></View>)}
        </Card>
        <Card>
          <AppText variant="h3">{t('vehicle.expenseRows')}</AppText>
          {d.expenseRows.map(r => <View key={r.category} style={s.row}><AppText variant="caption">{t(`ledger.cat.${r.category}`, { defaultValue: r.category })}</AppText><AmountText paise={r.amount} sensitive /></View>)}
        </Card>
        <ChartCard title={t('vehicle.last6')} data={d.months.map(m => ({ label: m.month.slice(5), value: Math.round(m.profit / 100) }))} />
      </>)}
    </View>
  );
}
