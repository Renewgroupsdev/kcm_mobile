import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Button } from '@/components/atoms';
import { Card, LoadingState } from '@/components/molecules';
import { NumberField, PhotoField, SelectField } from '@/components/inputs';
import { ScreenContainer } from '@/components/organisms';
import { makeStyles } from '@/core/theme';
import { useDieselIssueViewModel } from '../viewmodels/useIssueViewModels';

const useStyles = makeStyles(t => ({ gap: { gap: t.spacing.md } }));

/** inventory.diesel.issue - diesel to a vehicle (scan vehicle QR or select); litres <= stock and <= tank. */
export function DieselIssueScreen() {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useDieselIssueViewModel();
  return (
    <ScreenContainer title={t('inv.dieselIssue')} onBack={vm.goBack}>
      {vm.loading ? <LoadingState /> : vm.done ? (
        <View style={s.gap}><Card><AppText variant="h3" color="success">{t('inv.dieselDone')}</AppText></Card><Button title={t('inv.close')} onPress={vm.goBack} fullWidth /></View>
      ) : (
        <View style={s.gap}>
          <SelectField label={t('inv.vehicle')} value={vm.vehicleId} onChange={vm.setVehicleId} options={vm.vehicles} required />
          <Button title={t('inv.scanVehicle')} variant="secondary" size="md" leftIcon="qrcode-scan" onPress={vm.scanVehicle} fullWidth />
          {vm.stores.length > 1 ? <SelectField label={t('inv.store')} value={vm.storeId} onChange={vm.setStoreId} options={vm.stores} required /> : null}
          <AppText bold color={vm.available === 0 ? 'danger' : 'success'}>{t('inv.dieselStock', { qty: vm.available })}</AppText>
          {vm.capacity ? <AppText variant="caption" color="textSecondary">{t('inv.tank', { capacity: vm.capacity })}</AppText> : null}
          <NumberField label={t('inv.litres')} value={vm.litres} onChange={vm.setLitres} decimals={1} min={1} max={Math.min(vm.available, vm.capacity || vm.available)} required />
          <NumberField label={t('inv.engineHours')} value={vm.hours} onChange={vm.setHours} decimals={1} />
          <PhotoField label={t('inv.meterPhoto')} value={vm.photo} onChange={vm.setPhoto} />
          {vm.error ? <AppText color="danger">{vm.error}</AppText> : null}
          <Button title={t('inv.issueDiesel')} onPress={vm.submit} loading={vm.submitting} fullWidth />
        </View>
      )}
    </ScreenContainer>
  );
}
