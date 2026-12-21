import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Button } from '@/components/atoms';
import { Card, ListItem, SectionHeader } from '@/components/molecules';
import { TextField } from '@/components/inputs';
import { ScreenContainer } from '@/components/organisms';
import { makeStyles } from '@/core/theme';
import { useScanViewModel } from '../viewmodels/useStockViewModels';

const useStyles = makeStyles(t => ({ gap: { gap: t.spacing.md } }));

/** inventory.scan - SCAN FIRST, TYPE LAST. */
export function ScanScreen() {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useScanViewModel();
  return (
    <ScreenContainer title={t('nav.scan')}>
      <View style={s.gap}>
        <Button title={t('inv.scanButton')} leftIcon="barcode-scan" onPress={vm.scan} loading={vm.busy} fullWidth />
        <TextField label={t('inv.manualCode')} value={vm.manual} onChangeText={vm.setManual} autoCapitalize="characters" returnKeyType="search" onSubmitEditing={vm.submitManual} />
        <Button title={t('inv.find')} variant="secondary" onPress={vm.submitManual} disabled={!vm.manual.trim()} fullWidth />
        {vm.notFound ? <Card><AppText color="danger" bold>{t('inv.notFoundTitle', { code: vm.notFound })}</AppText><AppText variant="caption" color="textSecondary">{t('inv.askOffice')}</AppText></Card> : null}
        {vm.recent.length ? <SectionHeader title={t('inv.recent')} /> : null}
        {vm.recent.map(r => <ListItem key={r.code} title={r.name} subtitle={r.code} leftIcon="history" onPress={() => vm.open(r.code)} chevron />)}
      </View>
    </ScreenContainer>
  );
}
