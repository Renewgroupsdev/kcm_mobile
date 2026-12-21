import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AmountText, AppText, Badge, Button, Chip } from '@/components/atoms';
import { Card, ErrorState, LoadingState, SectionHeader } from '@/components/molecules';
import { DateField } from '@/components/inputs';
import { ScreenContainer } from '@/components/organisms';
import { makeStyles } from '@/core/theme';
import { FinanceCompare } from '@/domain/models/history';
import { Kpi, KpiRow } from '../components/HistoryParts';
import { monthLabel } from '../services/format';
import { useFinanceDashboardViewModel } from '../viewmodels/useFinanceViewModels';

const useStyles = makeStyles(t => ({
  gap: { gap: t.spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  chips: { flexDirection: 'row' },
}));

function Compare({ label, c }: { label: string; c: FinanceCompare }) {
  const { t } = useTranslation();
  const s = useStyles();
  return (
    <View style={s.row}>
      <AppText variant="caption">{label}</AppText>
      <AmountText paise={c.profit} sensitive />
      <Badge label={c.deltaPct === null ? t('finance.na') : `${c.deltaPct > 0 ? '+' : ''}${c.deltaPct}%`} tone={c.deltaPct === null ? 'neutral' : c.deltaPct >= 0 ? 'success' : 'danger'} />
    </View>
  );
}

/** accounts.finance - profit dashboard: month or any two dates, comparison, breakdown, rankings, drill-down to ledgers. */
export function FinanceScreen() {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useFinanceDashboardViewModel();
  const d = vm.data;
  return (
    <ScreenContainer title={t('nav.finance')} refreshing={vm.refreshing} onRefresh={vm.refetch} headerRight={<Button title={t('ledger.title')} variant="ghost" onPress={vm.openLedgers} />}>
      <View style={s.gap}>
        <View style={s.chips}>
          <Chip label={t('finance.month')} selected={!vm.custom} onPress={() => vm.setCustom(false)} />
          <Chip label={t('finance.custom')} selected={vm.custom} onPress={() => vm.setCustom(true)} />
        </View>
        {vm.custom ? (<>
          <DateField label={t('finance.from')} value={vm.range.from} onChange={v => v && vm.setRange({ ...vm.range, from: v.slice(0, 10) })} />
          <DateField label={t('finance.to')} value={vm.range.to} onChange={v => v && vm.setRange({ ...vm.range, to: v.slice(0, 10) })} />
        </>) : (
          <View style={s.nav}>
            <Button title="‹" variant="ghost" onPress={vm.prev} />
            <AppText variant="h3">{monthLabel(vm.range.from)}</AppText>
            <Button title="›" variant="ghost" onPress={vm.next} />
          </View>
        )}
        {vm.loading ? <LoadingState /> : vm.error || !d ? <ErrorState onRetry={vm.refetch} /> : (<>
          <KpiRow>
            <Kpi label={t('finance.income')}><AmountText paise={d.income} sensitive variant="h3" /></Kpi>
            <Kpi label={t('finance.expense')}><AmountText paise={d.expense} sensitive variant="h3" /></Kpi>
            <Kpi label={d.profit < 0 ? t('finance.loss') : t('finance.netProfit')}><AmountText paise={d.profit} sensitive variant="h2" color={d.profit < 0 ? 'danger' : 'success'} bold /></Kpi>
            <Kpi label={t('finance.receivable')}><AmountText paise={d.pendingReceivable} sensitive variant="h3" /></Kpi>
          </KpiRow>
          <Card>
            <AppText variant="h3">{t('finance.compare')}</AppText>
            <Compare label={t('finance.vsPrev')} c={d.compare.prevMonth} />
            <Compare label={t('finance.vsYear')} c={d.compare.lastYear} />
          </Card>
          <Card>
            <AppText variant="h3">{t('finance.incomeBreakdown')}</AppText>
            {(['hire', 'productSales', 'vehicleSaleProfit'] as const).map(k => <View key={k} style={s.row}><AppText variant="caption">{t(`finance.b.${k}`)}</AppText><AmountText paise={d.breakdown.income[k]} sensitive /></View>)}
            <AppText variant="h3">{t('finance.expenseBreakdown')}</AppText>
            {(['vehicle', 'productCost', 'officeSalary', 'rent', 'other'] as const).map(k => <View key={k} style={s.row}><AppText variant="caption">{t(`finance.b.${k}`)}</AppText><AmountText paise={d.breakdown.expense[k]} sensitive /></View>)}
          </Card>
          <SectionHeader title={t('finance.vehicles')} />
          {vm.ranked.map(v => (
            <Card key={v.vehicleId} onPress={() => vm.openVehicle(v.vehicleId)}>
              <View style={s.row}><AppText variant="h3">{v.vehicleName}</AppText><AmountText paise={v.profit} sensitive bold color={v.isLoss ? 'danger' : 'success'} /></View>
            </Card>
          ))}
          {vm.noIncome.length ? <SectionHeader title={t('finance.noIncome')} /> : null}
          {vm.noIncome.map(v => <Card key={v.vehicleId} onPress={() => vm.openVehicle(v.vehicleId)}><View style={s.row}><AppText>{v.vehicleName}</AppText><AmountText paise={v.expense} sensitive color="danger" /></View></Card>)}
          <SectionHeader title={t('finance.bySite')} />
          {vm.sites.map(x => <View key={x.siteId} style={s.row}><AppText variant="caption">{x.siteName}</AppText><AmountText paise={x.profit} sensitive color={x.isLoss ? 'danger' : 'success'} /></View>)}
          <SectionHeader title={t('finance.byCustomer')} />
          {vm.customers.map(x => <View key={x.customerId} style={s.row}><AppText variant="caption">{x.customerName}</AppText><AmountText paise={x.profit} sensitive color={x.isLoss ? 'danger' : 'success'} /></View>)}
          <SectionHeader title={t('finance.drill')} />
          <Button title={t('finance.incomeLedger')} variant="secondary" onPress={() => vm.openLedger('INCOME')} fullWidth />
          <Button title={t('finance.expenseLedger')} variant="secondary" onPress={() => vm.openLedger('EXPENSE')} fullWidth />
        </>)}
      </View>
    </ScreenContainer>
  );
}
