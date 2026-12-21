import React from 'react';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/atoms';
import { DynamicForm } from '@/components/dynamic-form/DynamicForm';
import { ErrorState, LoadingState } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { useSessionStore } from '@/core/session';
import { useDieselEntryViewModel } from '../viewmodels/useDieselEntryViewModel';

/** tracking.diesel.entry - bill photo may come from camera OR gallery. */
export function DieselEntryScreen() {
  const { t } = useTranslation();
  const vm = useDieselEntryViewModel();
  const permissions = useSessionStore(s => s.user?.permissions ?? []);
  return (
    <ScreenContainer title={t('diesel.title')} onBack={vm.goBack}>
      {vm.loading ? <LoadingState /> : vm.loadError || !vm.schema ? <ErrorState onRetry={vm.retry} /> : (
        <>
          <AppText color="textSecondary">{t('diesel.hint')}</AppText>
          <DynamicForm schema={vm.schema} initialValues={vm.initialValues} context={{ permissions, loadOptions: vm.loadOptions }} onSubmit={vm.submit} submitting={vm.submitting} />
          {vm.error ? <AppText color="danger" accessibilityRole="alert">{vm.error}</AppText> : null}
        </>
      )}
    </ScreenContainer>
  );
}
