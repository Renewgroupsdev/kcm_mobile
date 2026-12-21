import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Button, Switch } from '@/components/atoms';
import { Card, ErrorState, KeyValueRow, LoadingState } from '@/components/molecules';
import { DateField, NumberField, PhotoField, SelectField, TextField } from '@/components/inputs';
import { ScreenContainer } from '@/components/organisms';
import { makeStyles } from '@/core/theme';
import { formatDateTime } from '@/core/utils/date';
import { ChipStrip } from '@/modules/accounts/components/HistoryParts';
import { TargetType, useIssueViewModel } from '../viewmodels/useIssueViewModels';

const useStyles = makeStyles(t => ({ gap: { gap: t.spacing.md }, row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' } }));
const TYPES: TargetType[] = ['EMPLOYEE', 'VEHICLE', 'SITE'];

/** inventory.issue - issue an item (scan-first). Max quantity = available; never below zero. */
export function IssueScreen({ route }: { route: { params: { code: string } } }) {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useIssueViewModel(route.params.code);
  if (vm.slip && vm.item) {
    return (
      <ScreenContainer title={t('inv.issued')} onBack={vm.goBack}>
        <View style={s.gap}>
          <Card>
            <AppText variant="h2" color="success">{vm.slip.number}</AppText>
            <KeyValueRow label={t('inv.item')} value={vm.item.description} />
            <KeyValueRow label={t('inv.qty')} value={`${vm.slip.qty} ${vm.item.unit}`} />
            <KeyValueRow label={t(`inv.target.${vm.slip.to.type}`)} value={vm.targets.find(o => o.value === vm.slip?.to.id)?.label ?? vm.slip.to.id} />
            <KeyValueRow label={t('ledger.date')} value={formatDateTime(vm.slip.date)} />
          </Card>
          <Button title={t('inv.shareSlip')} leftIcon="share-variant" onPress={vm.shareSlip} fullWidth />
          <Button title={t('inv.scanNext')} variant="secondary" leftIcon="barcode-scan" onPress={vm.scanAnother} fullWidth />
        </View>
      </ScreenContainer>
    );
  }
  return (
    <ScreenContainer title={t('inv.issue')} subtitle={vm.item?.description} onBack={vm.goBack}>
      {vm.loading ? <LoadingState /> : vm.loadError || !vm.item ? <ErrorState onRetry={vm.retry} /> : (
        <View style={s.gap}>
          {vm.stores.length > 1 ? <SelectField label={t('inv.store')} value={vm.storeId} onChange={vm.setStoreId} options={vm.stores} required /> : null}
          <AppText color={vm.available === 0 ? 'danger' : 'success'} bold>{t('inv.available', { qty: vm.available, unit: vm.item.unit })}</AppText>
          <NumberField label={t('inv.qty')} value={vm.qty} onChange={vm.setQty} decimals={vm.item.unit === 'L' || vm.item.unit === 'MTR' ? 2 : 0} min={1} max={vm.available} required
            helper={vm.qty && vm.qty > vm.available ? t('error.insufficientStock', { available: vm.available, requested: vm.qty }) : undefined} error={vm.qty && vm.qty > vm.available ? t('inv.maxIs', { max: vm.available }) : undefined} />
          <AppText variant="caption" color="textSecondary">{t('inv.issueTo')}</AppText>
          <ChipStrip value={vm.toType} onChange={k => vm.setToType((k ?? 'EMPLOYEE') as TargetType)} options={TYPES.map(k => ({ key: k, label: t(`inv.target.${k}`) }))} />
          <SelectField label={t(`inv.target.${vm.toType}`)} value={vm.toId} onChange={vm.setToId} options={vm.targets} required />
          <TextField label={t('inv.purpose')} value={vm.purpose} onChangeText={vm.setPurpose} />
          <PhotoField label={t('inv.issuePhoto')} value={vm.photo} onChange={vm.setPhoto} required allowGallery={false} />
          <View style={s.row}><AppText>{t('inv.returnable')}</AppText><Switch value={vm.isReturnable} onValueChange={vm.setReturnable} /></View>
          {vm.isReturnable ? <DateField label={t('inv.expectedReturn')} value={vm.expected} onChange={vm.setExpected} /> : null}
          {vm.error ? <AppText color="danger">{vm.error}</AppText> : null}
          <Button title={t('inv.issue')} onPress={vm.submit} loading={vm.submitting} disabled={vm.available === 0} fullWidth />
        </View>
      )}
    </ScreenContainer>
  );
}
