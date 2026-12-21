import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Button, IconButton } from '@/components/atoms';
import { Card, ErrorState, LoadingState, TabBarTop } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { makeStyles } from '@/core/theme';
import { BillsTab, CallsTab, CustomerTotals, SitesTab, VehiclesTab } from '../components/CustomerTabs';
import { CustomerTab, useCustomerHistoryViewModel } from '../viewmodels/useCustomerViewModels';

const TABS: CustomerTab[] = ['sites', 'vehicles', 'bills', 'calls'];
const useStyles = makeStyles(t => ({
  gap: { gap: t.spacing.sm },
  icons: { flexDirection: 'row' },
}));

/** accounts.customer.history - header with call / WhatsApp, totals and tabs (Sites, Vehicles, Bills, Calls). */
export function CustomerHistoryScreen({ route }: { route: { params: { id: string } } }) {
  const s = useStyles();
  const { t } = useTranslation();
  const { id } = route.params;
  const vm = useCustomerHistoryViewModel(id);
  const c = vm.summary?.customer;
  return (
    <ScreenContainer
      title={c?.name ?? t('nav.customers')} onBack={vm.goBack}
      headerRight={<View style={s.icons}>
        <IconButton icon="phone" accessibilityLabel={t('followup.call')} onPress={vm.call} />
        <IconButton icon="whatsapp" accessibilityLabel="WhatsApp" onPress={vm.whatsapp} />
      </View>}
    >
      {vm.loading ? <LoadingState /> : vm.error || !c ? <ErrorState onRetry={vm.retry} /> : (
        <View style={s.gap}>
          <Card>
            <AppText variant="caption" color="textSecondary">{c.gstin}</AppText>
            <AppText variant="caption" color="textSecondary">{c.address}</AppText>
            <AppText variant="caption">{c.contactPerson} · {c.phone}</AppText>
          </Card>
          <CustomerTotals totals={vm.summary?.totals} />
          {vm.canLog ? <Button title={t('followup.logCall')} leftIcon="phone-log" variant="secondary" onPress={vm.logCall} fullWidth /> : null}
          <TabBarTop tabs={TABS.map(k => ({ key: k, label: t(`cust.tab.${k}`) }))} activeKey={vm.tab} onChange={k => vm.setTab(k as CustomerTab)} />
          {vm.tab === 'sites' ? <SitesTab id={id} /> : null}
          {vm.tab === 'vehicles' ? <VehiclesTab id={id} /> : null}
          {vm.tab === 'bills' ? <BillsTab id={id} /> : null}
          {vm.tab === 'calls' ? <CallsTab id={id} /> : null}
        </View>
      )}
    </ScreenContainer>
  );
}
