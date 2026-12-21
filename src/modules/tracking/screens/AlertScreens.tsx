import React from 'react';
import { useTranslation } from 'react-i18next';
import { AppText, StatusPill } from '@/components/atoms';
import { DynamicForm } from '@/components/dynamic-form/DynamicForm';
import { Card, EmptyState, ErrorState, KeyValueRow, ListItem, LoadingState } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { useAppNavigation } from '@/core/navigation';
import { formatDateTime } from '@/core/utils/date';
import { useAlertReasonViewModel, useMyAlertsViewModel } from '../viewmodels/useMyAlertsViewModel';

/** tracking.alerts.mine / tracking.alerts - open alerts (operators see only their own vehicle). */
export function MyAlertsScreen() {
  const { t } = useTranslation();
  const vm = useMyAlertsViewModel();
  const nav = useAppNavigation();
  return (
    <ScreenContainer title={t('nav.alerts')} onBack={nav.canGoBack() ? nav.goBack : undefined} refreshing={vm.refreshing} onRefresh={vm.refetch}>
      {vm.loading ? <LoadingState /> : vm.error ? <ErrorState onRetry={vm.refetch} /> : vm.alerts.length === 0 ? <EmptyState icon="bell-check-outline" title={t('alertReason.none')} /> : (
        <Card flush>
          {vm.alerts.map(a => (
            <ListItem key={a.id} chevron leftIcon="bell-alert" title={`${a.vehicleName} · ${t(`alertType.${a.type}`)}`} subtitle={formatDateTime(a.at)} right={<StatusPill status={a.status} />} onPress={() => vm.open(a.id)} />
          ))}
        </Card>
      )}
    </ScreenContainer>
  );
}

/** tracking.alerts.reason - give the office a reason for one alert. */
export function AlertReasonScreen({ route }: { route: { params: { id: string } } }) {
  const { t } = useTranslation();
  const vm = useAlertReasonViewModel(route.params.id);
  return (
    <ScreenContainer title={t('alertReason.title')} onBack={vm.goBack}>
      {vm.loading ? <LoadingState /> : vm.isError || !vm.schema || !vm.alert ? <ErrorState onRetry={vm.retry} /> : (
        <>
          <Card>
            <KeyValueRow label={t('alertReason.vehicle')} value={vm.alert.vehicleName} />
            <KeyValueRow label={t('alertReason.type')} value={t(`alertType.${vm.alert.type}`)} />
            <KeyValueRow label={t('alertReason.time')} value={formatDateTime(vm.alert.at)} />
            <AppText variant="bodySmall" color="textSecondary">{vm.alert.details}</AppText>
          </Card>
          {vm.alert.status === 'OPEN' ? (
            <DynamicForm schema={vm.schema} context={{ permissions: vm.permissions }} onSubmit={vm.submit} submitting={vm.submitting} />
          ) : (
            <KeyValueRow label={t('alertReason.given')} value={`${vm.alert.reason ?? ''} ${vm.alert.remark ?? ''}`} />
          )}
          {vm.error ? <AppText color="danger" accessibilityRole="alert">{vm.error}</AppText> : null}
        </>
      )}
    </ScreenContainer>
  );
}
