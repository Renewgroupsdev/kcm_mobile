import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Badge, Button } from '@/components/atoms';
import { BottomSheet, Card, EmptyState, ErrorState, ListItem, LoadingState, Timeline } from '@/components/molecules';
import { DateField, NumberField, SearchBar, SelectField, TextField } from '@/components/inputs';
import { ScreenContainer } from '@/components/organisms';
import { makeStyles } from '@/core/theme';
import { formatDate } from '@/core/utils/date';
import { RequestStatus } from '@/domain/models';
import { ChipStrip } from '@/modules/accounts/components/HistoryParts';
import { Priority, usePrCreateViewModel, usePrListViewModel } from '../viewmodels/usePurchaseViewModels';

const useStyles = makeStyles(t => ({
  gap: { gap: t.spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
}));
const TONE: Record<RequestStatus, 'warning' | 'success' | 'danger' | 'info'> = { PENDING: 'warning', APPROVED: 'success', REJECTED: 'danger', ORDERED: 'info' };

const steps = (status: RequestStatus, t: (k: string) => string) => [
  { title: t('inv.pr.step.requested'), state: 'done' as const },
  { title: t('inv.pr.step.approval'), state: status === 'PENDING' ? 'current' as const : status === 'REJECTED' ? 'rejected' as const : 'done' as const },
  { title: t('inv.pr.step.po'), state: status === 'ORDERED' ? 'done' as const : 'pending' as const },
];

/** inventory.purchase - my purchase requests with status and a small approval stepper. */
export function PurchaseListScreen() {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = usePrListViewModel();
  return (
    <ScreenContainer title={t('nav.purchase')} refreshing={vm.refreshing} onRefresh={vm.refetch} footer={vm.canCreate ? <Button title={t('inv.pr.new')} leftIcon="plus" onPress={vm.create} fullWidth /> : undefined}>
      <View style={s.gap}>
        {vm.loading ? <LoadingState /> : vm.error ? <ErrorState onRetry={vm.refetch} /> : vm.rows.length === 0 ? <EmptyState icon="cart-outline" title={t('inv.pr.none')} /> : vm.rows.map(r => (
          <Card key={r.id}>
            <View style={s.row}><AppText variant="h3">{r.number}</AppText><Badge label={t(`inv.pr.status.${r.status}`)} tone={TONE[r.status]} /></View>
            <AppText>{r.itemName} × {r.qty}</AppText>
            <AppText variant="caption" color="textSecondary">{formatDate(r.date)} · {t('inv.pr.required', { date: formatDate(r.requiredDate) })}{r.priority === 'URGENT' ? ` · ${t('inv.pr.priority.URGENT')}` : ''}</AppText>
            <Timeline entries={steps(r.status, t as never)} />
          </Card>
        ))}
      </View>
    </ScreenContainer>
  );
}

const PRIORITIES: Priority[] = ['LOW', 'NORMAL', 'URGENT'];

/** inventory.pr.create - item by scan / search only; transfer suggestion sheet before sending. */
export function PurchaseCreateScreen() {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = usePrCreateViewModel();
  return (
    <ScreenContainer title={t('inv.pr.new')} onBack={vm.goBack}>
      <View style={s.gap}>
        {vm.item ? (
          <Card onPress={() => vm.pick(null)}><AppText variant="h3">{vm.item.description}</AppText><AppText variant="caption" color="textSecondary">{vm.item.code} · {t('inv.availableMine')}: {vm.item.available} {vm.item.unit}</AppText></Card>
        ) : (<>
          <Button title={t('inv.scanButton')} variant="secondary" leftIcon="barcode-scan" onPress={vm.scanItem} fullWidth />
          <SearchBar value={vm.search} onChangeText={vm.setSearch} placeholder={t('inv.searchHint')} debounceMs={300} />
          {vm.search.trim() ? vm.results.map(i => <ListItem key={i.id} title={i.description} subtitle={`${i.code} · ${i.available} ${i.unit}`} onPress={() => vm.pick(i)} chevron />) : null}
        </>)}
        <NumberField label={t('inv.qty')} value={vm.qty} onChange={vm.setQty} min={1} required />
        <TextField label={t('inv.pr.reason')} value={vm.reason} onChangeText={vm.setReason} required />
        <SelectField label={t('inv.pr.site')} value={vm.siteId} onChange={vm.setSiteId} options={vm.sites} required />
        <DateField label={t('inv.pr.requiredDate')} value={vm.required} onChange={vm.setRequired} minimumDate={new Date()} required />
        <ChipStrip value={vm.priority} onChange={k => vm.setPriority((k ?? 'NORMAL') as Priority)} options={PRIORITIES.map(p => ({ key: p, label: t(`inv.pr.priority.${p}`) }))} />
        <TextField label={t('inv.pr.remark')} value={vm.remark} onChangeText={vm.setRemark} multiline />
        {vm.error ? <AppText color="danger">{vm.error}</AppText> : null}
        <Button title={t('inv.pr.send')} onPress={vm.submit} loading={vm.submitting} fullWidth />
      </View>
      <BottomSheet visible={!!vm.suggest} onClose={vm.closeSuggest} title={t('inv.pr.suggestTitle')}>
        {(vm.suggest ?? []).map(l => <AppText key={l.storeId}>{t('inv.pr.suggestLine', { store: l.storeName, qty: l.qty })}</AppText>)}
        <View style={s.gap}>
          {vm.canTransfer ? <Button title={t('inv.pr.requestTransfer')} onPress={vm.requestTransfer} fullWidth /> : null}
          <Button title={t('inv.pr.stillRaise')} variant="secondary" onPress={vm.stillRaise} fullWidth />
        </View>
      </BottomSheet>
    </ScreenContainer>
  );
}
