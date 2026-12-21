import React from 'react';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/atoms';
import { DynamicForm } from '@/components/dynamic-form/DynamicForm';
import { Card, ErrorState, LoadingState } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { AmountText } from '@/components/atoms';
import { useLogCallViewModel } from '../viewmodels/useLogCallViewModel';

/** accounts.calllist.log - "Log call result" (modal sheet). */
export function LogCallScreen({ route }: { route: { params: { customerId: string } } }) {
  const { t } = useTranslation();
  const vm = useLogCallViewModel(route.params.customerId);
  return (
    <ScreenContainer title={t('followup.logCall')} subtitle={vm.customer?.customer.name} onBack={vm.goBack}>
      {vm.loading ? <LoadingState /> : vm.isError || !vm.schema ? <ErrorState onRetry={vm.retry} /> : (
        <>
          {vm.customer ? (
            <Card>
              <AppText variant="caption" color="textSecondary">{t('followup.totalPending')}</AppText>
              <AmountText paise={vm.customer.balance.totalPending} variant="h2" sensitive bold />
            </Card>
          ) : null}
          {vm.error ? <AppText variant="body" color="danger">{vm.error}</AppText> : null}
          <DynamicForm schema={vm.schema} context={{ permissions: vm.permissions }} initialValues={vm.initialValues} onSubmit={vm.submit} submitting={vm.submitting} />
        </>
      )}
    </ScreenContainer>
  );
}
