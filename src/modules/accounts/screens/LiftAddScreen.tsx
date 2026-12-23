import React, { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { AppText, Button } from '@/components/atoms';
import { DynamicForm } from '@/components/dynamic-form/DynamicForm';
import { ErrorState, LoadingState } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { useLiftAddViewModel } from '../viewmodels/useLiftViewModels';

/** accounts.vehicle.lift.add - add a crane work record (tons lifted). The Save button is fixed at the bottom. */
export function LiftAddScreen({ route }: { route?: { params?: { vehicleId?: string } } }) {
  const { t } = useTranslation();
  const vm = useLiftAddViewModel(route?.params?.vehicleId);
  const submitRef = useRef<(() => void) | null>(null);
  return (
    <ScreenContainer
      title={t('lift.add')} onBack={vm.goBack}
      footer={vm.schema && !vm.loading ? <Button title={t(vm.schema.submitLabelKey)} size="xl" leftIcon="content-save" loading={vm.submitting} onPress={() => submitRef.current?.()} fullWidth /> : undefined}>
      {vm.loading ? <LoadingState /> : vm.isError || !vm.schema ? <ErrorState onRetry={vm.retry} /> : (
        <>
          <AppText variant="bodySmall" color="textSecondary" style={{ marginBottom: 12 }}>{t('lift.hint')}</AppText>
          {vm.error ? <AppText color="danger">{vm.error}</AppText> : null}
          <DynamicForm schema={vm.schema} context={{ permissions: vm.permissions, loadOptions: vm.loadOptions }} initialValues={vm.initialValues} onSubmit={vm.submit} submitting={vm.submitting} hideSubmit submitRef={submitRef} />
        </>
      )}
    </ScreenContainer>
  );
}
