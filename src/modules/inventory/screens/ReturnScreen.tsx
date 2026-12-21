import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Button } from '@/components/atoms';
import { Card, ErrorState, LoadingState } from '@/components/molecules';
import { NumberField, PhotoField, SelectField, TextField } from '@/components/inputs';
import { ScreenContainer } from '@/components/organisms';
import { makeStyles } from '@/core/theme';
import { ReturnCondition } from '@/domain/models';
import { ChipStrip } from '@/modules/accounts/components/HistoryParts';
import { useReturnViewModel } from '../viewmodels/useIssueViewModels';

const useStyles = makeStyles(t => ({ gap: { gap: t.spacing.md } }));
const CONDITIONS: ReturnCondition[] = ['OK', 'DAMAGED', 'LOST'];

/** inventory.return - OK -> back to stock; DAMAGED -> repair record; LOST -> lost record (charge note). */
export function ReturnScreen({ route }: { route: { params: { code: string; condition?: ReturnCondition } } }) {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useReturnViewModel(route.params.code, route.params.condition);
  if (vm.done) {
    return (
      <ScreenContainer title={t('inv.return')} onBack={vm.goBack}>
        <View style={s.gap}>
          <Card><AppText variant="h3" color="success">{t(`inv.returnDone.${vm.done}`)}</AppText></Card>
          <Button title={t('inv.close')} onPress={vm.goBack} fullWidth />
        </View>
      </ScreenContainer>
    );
  }
  return (
    <ScreenContainer title={t('inv.return')} subtitle={vm.item?.description} onBack={vm.goBack}>
      {vm.loading ? <LoadingState /> : vm.loadError || !vm.item ? <ErrorState onRetry={vm.retry} /> : (
        <View style={s.gap}>
          {vm.holders.length === 0 ? <AppText color="warning">{t('inv.nobodyHolds')}</AppText> : (
            <SelectField label={t('inv.returnFrom')} value={vm.holderKey} onChange={vm.setHolderKey} options={vm.holders.map(h => ({ value: h.key, label: h.label }))} required />
          )}
          {vm.stores.length > 1 ? <SelectField label={t('inv.store')} value={vm.storeId} onChange={vm.setStoreId} options={vm.stores} required /> : null}
          <NumberField label={t('inv.qty')} value={vm.qty} onChange={vm.setQty} min={1} max={vm.holder?.qty} required helper={vm.holder ? t('inv.held', { qty: vm.holder.qty }) : undefined} />
          <AppText variant="caption" color="textSecondary">{t('inv.condition')}</AppText>
          <ChipStrip value={vm.condition} onChange={k => vm.setCondition((k ?? 'OK') as ReturnCondition)} options={CONDITIONS.map(c => ({ key: c, label: t(`inv.cond.${c}`) }))} />
          {vm.condition === 'LOST' ? <Card><AppText color="warning">{t('inv.lostNote')}</AppText></Card> : null}
          {vm.condition !== 'OK' ? <TextField label={t(vm.condition === 'LOST' ? 'inv.reason' : 'inv.problem')} value={vm.remark} onChangeText={vm.setRemark} multiline required /> : null}
          {vm.condition === 'DAMAGED' ? <PhotoField label={t('inv.damagePhoto')} value={vm.photo} onChange={vm.setPhoto} required /> : null}
          {vm.error ? <AppText color="danger">{vm.error}</AppText> : null}
          <Button title={t('inv.recordReturn')} onPress={vm.submit} loading={vm.submitting} disabled={vm.holders.length === 0} fullWidth />
        </View>
      )}
    </ScreenContainer>
  );
}
