import React from 'react';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/atoms';
import { DynamicForm } from '@/components/dynamic-form/DynamicForm';
import { ErrorState, LoadingState } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { useGadarAddViewModel } from '../viewmodels/useGadarViewModels';

/** accounts.gadar.add - Gadar entry (or same-day edit by the creator; read-only afterwards). */
export function GadarAddScreen({ route }: { route?: { params?: { id?: string } } }) {
  const { t } = useTranslation();
  const vm = useGadarAddViewModel(route?.params?.id);
  return (
    <ScreenContainer title={t('gadar.add')} onBack={vm.goBack}>
      {vm.loading ? <LoadingState /> : vm.isError || !vm.schema ? <ErrorState onRetry={vm.retry} /> : (
        <>
          {vm.readOnly ? <AppText color="warning">{t('gadar.readOnly')}</AppText> : null}
          {vm.error ? <AppText color="danger">{vm.error}</AppText> : null}
          {vm.readOnly ? null : <DynamicForm schema={vm.schema} context={{ permissions: vm.permissions, loadOptions: vm.loadOptions }} initialValues={vm.initialValues} onSubmit={vm.submit} submitting={vm.submitting} />}
        </>
      )}
    </ScreenContainer>
  );
}
