import React, { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { AppText, Button } from '@/components/atoms';
import { DynamicForm } from '@/components/dynamic-form/DynamicForm';
import { ErrorState, LoadingState } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { SelectField } from '@/components/inputs';
import { formatINR } from '@/core/utils/money';
import { useExpenseAddViewModel } from '../viewmodels/useExpenseViewModels';

/** accounts.expense.add - DynamicForm 'expense'. Saves offline (outbox); edit/delete only while SUBMITTED and same day. */
export function ExpenseAddScreen({ route }: { route?: { params?: { id?: string; staff?: boolean; employeeId?: string } } }) {
  const { t } = useTranslation();
  const vm = useExpenseAddViewModel(route?.params?.id, route?.params?.staff, route?.params?.employeeId);
  const whoOptions = [{ value: 'me', label: t('expense.myself') }, ...vm.staffOptions];
  const submitRef = useRef<(() => void) | null>(null);
  const locked = vm.readOnly && !!route?.params?.id;
  const left = vm.balance && vm.config ? vm.balance.monthlyLimit - vm.balance.monthSpent : undefined;
  return (
    <ScreenContainer title={route?.params?.id ? t('expense.edit') : t(vm.proxy ? 'expense.addForStaff' : 'nav.addExpense')} onBack={vm.goBack}
      footer={vm.schema && !vm.loading && !locked ? <Button title={t(vm.schema.submitLabelKey)} size="xl" loading={vm.submitting} onPress={() => submitRef.current?.()} fullWidth /> : undefined}>
      {vm.loading ? <LoadingState /> : vm.isError || !vm.schema ? <ErrorState onRetry={vm.retry} /> : (
        <>
          {vm.canStaff && !route?.params?.id ? <SelectField searchable label={t('expense.forWhom')} placeholder={t('expense.pickStaff')} options={whoOptions} value={vm.who} onChange={vm.setWho} /> : null}
          {!vm.canStaff && !vm.proxy && left !== undefined ? <AppText variant="caption" color={left < 0 ? 'danger' : 'textSecondary'}>{t(vm.config?.mode === 'LIMIT' ? 'expense.limitLeft' : 'expense.allowanceLeft', { amount: formatINR(left) })}</AppText> : null}
          {vm.readOnly && route?.params?.id ? <AppText color="warning">{t('expense.locked')}</AppText> : null}
          {vm.error ? <AppText color="danger">{vm.error}</AppText> : null}
          {vm.readOnly && route?.params?.id ? null : <DynamicForm schema={vm.schema} context={{ permissions: vm.permissions, loadOptions: vm.loadOptions }} initialValues={vm.initialValues} onSubmit={vm.submit} submitting={vm.submitting} hideSubmit submitRef={submitRef} expandFields={vm.needBill ? ['billPhoto'] : []} />}
        </>
      )}
    </ScreenContainer>
  );
}
