import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, IconButton, StatusPill } from '@/components/atoms';
import { ErrorState, LoadingState, TabBarTop } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { makeStyles } from '@/core/theme';
import { ExpensesTab, FinanceTab, OverviewTab, ServiceTab, SitesTab, TrackingTab } from '../components/VehicleTabs';
import { PERIODS } from '../services/periods';
import { useVehicleHistoryViewModel, VehicleTab } from '../viewmodels/useVehicleViewModels';

const useStyles = makeStyles(t => ({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: t.spacing.sm },
  icons: { flexDirection: 'row' },
}));

/** accounts.vehicle.history - tabbed vehicle history; each tab loads its own data when opened. */
export function VehicleHistoryScreen({ route }: { route: { params: { id: string; tab?: VehicleTab } } }) {
  const s = useStyles();
  const { t } = useTranslation();
  const { id, tab: initial } = route.params;
  const vm = useVehicleHistoryViewModel(id, initial);
  const v = vm.vehicle;
  return (
    <ScreenContainer
      title={v?.name ?? t('nav.vehicles')} subtitle={v ? v.regNo ?? t('vehicle.notRegistered', { chassis: v.chassisNo.slice(-4) }) : undefined} onBack={vm.goBack}
      headerRight={<View style={s.icons}>
        {vm.overview?.present.operatorPhone ? <IconButton icon="phone" accessibilityLabel={t('vehicle.callOperator')} onPress={vm.callOperator} /> : null}
        <IconButton icon="share-variant" accessibilityLabel={t('vehicle.sharePdf')} onPress={vm.sharePdf} />
      </View>}
    >
      {vm.loading ? <LoadingState /> : vm.error || !v ? <ErrorState onRetry={vm.retry} /> : (<>
        <View style={s.head}><AppText variant="caption" color="textSecondary">{t(`vehicle.type.${v.type}`)}</AppText><StatusPill status={v.status} label={t(`vehicle.status.${v.status}`)} /></View>
        <TabBarTop tabs={vm.tabs.map(k => ({ key: k, label: t(`vehicle.tab.${k}`) }))} activeKey={vm.tab} onChange={k => vm.setTab(k as VehicleTab)} />
        <View style={{ height: 12 }} />
        {vm.tab === 'overview' ? <OverviewTab data={vm.overview} period={vm.period} setPeriod={vm.setPeriod} periods={PERIODS} /> : null}
        {vm.tab === 'sites' ? <SitesTab id={id} /> : null}
        {vm.tab === 'service' ? <ServiceTab id={id} /> : null}
        {vm.tab === 'expenses' ? <ExpensesTab id={id} /> : null}
        {vm.tab === 'tracking' ? <TrackingTab id={id} /> : null}
        {vm.tab === 'finance' ? <FinanceTab id={id} /> : null}
      </>)}
    </ScreenContainer>
  );
}
