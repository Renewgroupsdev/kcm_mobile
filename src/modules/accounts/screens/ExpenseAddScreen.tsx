import React from 'react';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/atoms';
import { DynamicForm } from '@/components/dynamic-form/DynamicForm';
import { ErrorState, LoadingState } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { formatINR } from '@/core/utils/money';
import { useExpenseAddViewModel } from '../viewmodels/useExpenseViewModels';

/** accounts.expense.add - DynamicForm 'expense'. Saves offline (outbox); edit/delete only while SUBMITTED and same day. */
export function ExpenseAddScreen({ route }: { route?: { params?: { id?: string } } }) {
  const { t } = useTranslation();
  const vm = useExpenseAddViewModel(route?.params?.id);
  const left = vm.balance && vm.config ? vm.balance.monthlyLimit - vm.balance.monthSpent : undefined;
  return (
    <ScreenContainer title={route?.params?.id ? t('expense.edit') : t('nav.addExpense')} onBack={vm.goBack}>
      {vm.loading ? <LoadingState /> : vm.isError || !vm.schema ? <ErrorState onRetry={vm.retry} /> : (
        <>
          {left !== undefined ? <AppText variant="caption" color={left < 0 ? 'danger' : 'textSecondary'}>{t(vm.config?.mode === 'LIMIT' ? 'expense.limitLeft' : 'expense.allowanceLeft', { amount: formatINR(left) })}</AppText> : null}
          {vm.readOnly && route?.params?.id ? <AppText color="warning">{t('expense.locked')}</AppText> : null}
          {vm.error ? <AppText color="danger">{vm.error}</AppText> : null}
          {vm.readOnly && route?.params?.id ? null : <DynamicForm schema={vm.schema} context={{ permissions: vm.permissions }} initialValues={vm.initialValues} onSubmit={vm.submit} submitting={vm.submitting} />}
        </>
      )}
    </ScreenContainer>
  );
}
