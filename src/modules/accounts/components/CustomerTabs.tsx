import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AmountText, AppText, Badge, Chip } from '@/components/atoms';
import { Card, EmptyState, ErrorState, LoadingState, SectionHeader, Timeline } from '@/components/molecules';
import { makeStyles } from '@/core/theme';
import { formatDate, formatDateTime } from '@/core/utils/date';
import { CustomerDocKind } from '@/domain/models/history';
import { useCustomerBillsViewModel, useCustomerCallsViewModel, useCustomerSitesViewModel, useCustomerVehiclesViewModel } from '../viewmodels/useCustomerViewModels';
import { Kpi, KpiRow } from './HistoryParts';

const useStyles = makeStyles(t => ({
  gap: { gap: t.spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  child: { paddingLeft: t.spacing.md, borderLeftWidth: 2, borderLeftColor: t.colors.border, marginTop: t.spacing.xs },
}));

const DOC_KINDS: CustomerDocKind[] = ['QUOTATION', 'WORK_ORDER', 'BILL', 'CREDIT_NOTE', 'DEBIT_NOTE'];

export function CustomerTotals({ totals }: { totals?: { billed: number; received: number; retention: number; tds: number; pending: number } }) {
  const { t } = useTranslation();
  if (!totals) {
    return null;
  }
  return (
    <KpiRow>
      <Kpi label={t('cust.billed')}><AmountText paise={totals.billed} sensitive variant="h3" /></Kpi>
      <Kpi label={t('cust.received')}><AmountText paise={totals.received} sensitive variant="h3" /></Kpi>
      <Kpi label={t('cust.retention')}><AmountText paise={totals.retention} sensitive variant="h3" /></Kpi>
      <Kpi label={t('cust.tds')}><AmountText paise={totals.tds} sensitive variant="h3" /></Kpi>
      <Kpi label={t('cust.pending')}><AmountText paise={totals.pending} sensitive variant="h3" color="danger" /></Kpi>
    </KpiRow>
  );
}

/** Customer -> Site -> Vehicle tree; Running | Completed; gadar rows under each site. */
export function SitesTab({ id }: { id: string }) {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useCustomerSitesViewModel(id);
  if (vm.loading) {
    return <LoadingState />;
  }
  if (vm.error) {
    return <ErrorState onRetry={vm.refetch} />;
  }
  return (
    <View style={s.gap}>
      <View style={s.chips}>
        <Chip label={t('cust.running')} selected={!vm.completed} onPress={() => vm.setCompleted(false)} />
        <Chip label={t('cust.completed')} selected={vm.completed} onPress={() => vm.setCompleted(true)} />
      </View>
      {vm.nodes.length === 0 ? <EmptyState icon="map-marker-off" title={t('cust.noSites')} /> : vm.nodes.map(n => (
        <Card key={n.siteId} onPress={() => vm.toggle(n.siteId)}>
          <View style={s.row}><AppText variant="h3">{n.name}</AppText><Badge label={vm.open[n.siteId] ? '▲' : '▼'} tone="neutral" /></View>
          {n.totals ? <View style={s.row}><AmountText paise={n.totals.billed} sensitive /><AmountText paise={n.totals.pending} sensitive color="danger" /></View> : null}
          {vm.open[n.siteId] ? (
            <View style={s.child}>
              {n.vehicles.map(v => (
                <View key={`${v.vehicleId}-${v.from}`} style={{ marginBottom: 6 }}>
                  <AppText variant="body" bold>{v.name}</AppText>
                  <AppText variant="caption" color="textSecondary">{formatDate(v.from)} – {formatDate(v.to)} · {t('cust.vehLine', { days: v.days, actual: v.actualHours, ot: v.overtimeHours })}</AppText>
                  {v.operatorName ? <AppText variant="caption" color="textSecondary">{v.operatorName}</AppText> : null}
                  {v.billed !== undefined ? <AmountText paise={v.billed} sensitive /> : null}
                </View>
              ))}
              {n.gadar.map(g => <AppText key={g.id} variant="caption" color="accent">{t('cust.gadarLine', { date: formatDate(g.date), count: g.count, days: g.days, tons: g.tons })}</AppText>)}
            </View>
          ) : null}
        </Card>
      ))}
    </View>
  );
}

export function VehiclesTab({ id }: { id: string }) {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useCustomerVehiclesViewModel(id);
  if (vm.loading) {
    return <LoadingState />;
  }
  if (vm.error) {
    return <ErrorState onRetry={vm.refetch} />;
  }
  return (
    <View style={s.gap}>
      {vm.rows.length === 0 ? <EmptyState icon="truck-outline" title={t('vehicle.none')} /> : vm.rows.map(v => (
        <Card key={`${v.vehicleId}-${v.siteName}-${v.from}`}>
          <AppText variant="h3">{v.name}</AppText>
          <AppText variant="caption" color="textSecondary">{v.siteName} · {formatDate(v.from)} – {formatDate(v.to)}</AppText>
          <AppText variant="caption">{t('cust.vehLine', { days: v.days, actual: v.actualHours, ot: v.overtimeHours })}</AppText>
          {v.rate !== undefined ? <View style={s.row}><AppText variant="caption">{v.rateType}</AppText><AmountText paise={v.rate} sensitive /></View> : null}
        </Card>
      ))}
    </View>
  );
}

export function BillsTab({ id }: { id: string }) {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useCustomerBillsViewModel(id);
  if (vm.loading) {
    return <LoadingState />;
  }
  if (vm.error) {
    return <ErrorState onRetry={vm.refetch} />;
  }
  return (
    <View style={s.gap}>
      <View style={s.chips}>{DOC_KINDS.map(k => <Chip key={k} label={t(`cust.doc.${k}`)} selected={vm.kind === k} onPress={() => vm.setKind(k)} />)}</View>
      {vm.rows.length === 0 ? <EmptyState icon="file-document-outline" title={t('cust.noDocs')} /> : vm.rows.map(r => (
        <Card key={r.id}>
          <View style={s.row}><AppText variant="h3">{r.number}</AppText>{r.amount !== undefined ? <AmountText paise={r.amount} sensitive bold /> : null}</View>
          <AppText variant="caption" color="textSecondary">{formatDate(r.date)} · {r.siteName} · {r.status}</AppText>
        </Card>
      ))}
      {vm.perSite.length ? <SectionHeader title={t('cust.perSite')} /> : null}
      {vm.perSite.map(p => <View key={p.siteId} style={s.row}><AppText variant="caption">{p.siteName}</AppText>{p.pending !== undefined ? <AmountText paise={p.pending} sensitive color="danger" /> : null}</View>)}
    </View>
  );
}

export function CallsTab({ id }: { id: string }) {
  const { t } = useTranslation();
  const vm = useCustomerCallsViewModel(id);
  if (vm.loading) {
    return <LoadingState />;
  }
  if (vm.error) {
    return <ErrorState onRetry={vm.refetch} />;
  }
  if (vm.calls.length === 0) {
    return <EmptyState icon="phone-off" title={t('followup.noCalls')} />;
  }
  return (
    <Timeline entries={vm.calls.map(c => ({
      title: `${t(`followup.result.${c.result}`, { defaultValue: c.result })} · ${c.byName}`,
      subtitle: `${c.remark}${c.promisedDate ? ` · ${t('followup.promised')} ${formatDate(c.promisedDate)}` : ''}`,
      time: formatDateTime(c.calledAt),
      state: c.missed ? 'rejected' as const : 'done' as const,
    }))} />
  );
}
