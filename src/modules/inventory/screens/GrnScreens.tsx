import React, { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Badge, Button, Checkbox } from '@/components/atoms';
import { ProgressBar } from '@/components/atoms/ProgressBar';
import { Card, EmptyState, ErrorState, LoadingState, TabBarTop } from '@/components/molecules';
import { NumberField, PhotoField, TextField } from '@/components/inputs';
import { ScreenContainer } from '@/components/organisms';
import { makeStyles } from '@/core/theme';
import { formatDate } from '@/core/utils/date';
import { Photo } from '@/domain/models';
import { useGrnCreateViewModel, useGrnListViewModel } from '../viewmodels/useGrnViewModels';

const useStyles = makeStyles(t => ({
  gap: { gap: t.spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  two: { flexDirection: 'row', gap: t.spacing.sm },
  grow: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
}));

/** inventory.grn.list - purchase orders waiting for goods at my store. */
export function GrnListScreen() {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useGrnListViewModel();
  return (
    <ScreenContainer title={t('inv.grn.title')} refreshing={vm.refreshing} onRefresh={vm.refetch}>
      <View style={s.gap}>
        {vm.loading ? <LoadingState /> : vm.error ? <ErrorState onRetry={vm.refetch} /> : vm.rows.length === 0 ? <EmptyState icon="package-variant" title={t('inv.grn.none')} /> : vm.rows.map(r => (
          <Card key={r.po.id} onPress={() => vm.open(r.po.id)}>
            <View style={s.row}><AppText variant="h3">{r.po.number}</AppText><Badge label={t(`inv.grn.status.${r.po.status}`)} tone={r.po.status === 'PARTIAL' ? 'warning' : 'info'} /></View>
            <AppText variant="caption" color="textSecondary">{formatDate(r.po.date)} · {r.po.vendorName} · {t('inv.grn.items', { count: r.po.lines.length })}</AppText>
            <View style={s.row}><AppText variant="caption">{t('inv.grn.progress')}</AppText><AppText variant="caption" bold>{r.received} / {r.ordered}</AppText></View>
            <ProgressBar value={r.progress} />
          </Card>
        ))}
      </View>
    </ScreenContainer>
  );
}

function SerialEditor({ serials, need, onAdd, onRemove }: { serials: string[]; need: number; onAdd: (s: string) => void; onRemove: (s: string) => void }) {
  const s = useStyles();
  const { t } = useTranslation();
  const [v, setV] = useState('');
  return (
    <View style={s.gap}>
      <AppText variant="caption" color={serials.length === need ? 'success' : 'warning'}>{t('inv.grn.serials', { have: serials.length, need })}</AppText>
      <View style={s.two}>
        <View style={s.grow}><TextField value={v} onChangeText={setV} placeholder={t('inv.grn.serialHint')} autoCapitalize="characters" /></View>
        <Button title={t('inv.grn.add')} size="md" onPress={() => { onAdd(v); setV(''); }} />
      </View>
      <View style={s.chips}>{serials.map(x => <Badge key={x} label={`${x} ✕`} tone="info" />)}</View>
      {serials.map(x => <Button key={x} title={`${t('inv.grn.remove')} ${x}`} size="md" variant="ghost" onPress={() => onRemove(x)} />)}
    </View>
  );
}

/** inventory.grn.create - 1 Checklist, 2 Lines, 3 Photos + invoice. */
export function GrnCreateScreen({ route }: { route: { params: { poId: string } } }) {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useGrnCreateViewModel(route.params.poId);
  if (vm.result) {
    return (
      <ScreenContainer title={t('inv.grn.title')} onBack={vm.goBack}>
        <View style={s.gap}>
          <Card>
            <AppText variant="h2" color="success">{vm.result.number}</AppText>
            <AppText>{t('inv.grn.poStatus', { status: t(`inv.grn.status.${vm.po?.status === 'CLOSED' ? 'CLOSED' : 'PARTIAL'}`) })}</AppText>
            {vm.result.purchaseReturnSuggestion?.length ? <AppText color="warning">{t('inv.grn.returnSuggestion', { qty: vm.result.purchaseReturnSuggestion.reduce((a, b) => a + b.qty, 0) })}</AppText> : null}
          </Card>
          <Button title={t('inv.close')} onPress={vm.goBack} fullWidth />
        </View>
      </ScreenContainer>
    );
  }
  return (
    <ScreenContainer title={vm.po?.number ?? t('inv.grn.title')} subtitle={vm.po?.vendorName} onBack={vm.goBack}>
      {vm.loading ? <LoadingState /> : vm.loadError || !vm.po ? <ErrorState onRetry={vm.retry} /> : (
        <View style={s.gap}>
          <TabBarTop tabs={[0, 1, 2].map(i => ({ key: String(i), label: t(`inv.grn.step${i + 1}`) }))} activeKey={String(vm.step)} onChange={k => vm.setStep(Number(k))} />
          {vm.step === 0 ? (<>
            {vm.checklistKeys.map(k => <Checkbox key={k} label={t(`inv.grn.check.${k}`)} checked={!!vm.checklist[k]} onChange={() => vm.toggle(k)} />)}
            {vm.needsEway ? <TextField label={t('inv.grn.supplierEway')} value={vm.eway} onChangeText={vm.setEway} keyboardType="number-pad" required helper={t('inv.grn.ewayHint')} /> : null}
            <TextField label={t('inv.grn.vehicleNo')} value={vm.vehicleNo} onChangeText={vm.setVehicleNo} autoCapitalize="characters" />
          </>) : null}
          {vm.step === 1 ? (<>
            <Button title={t('inv.grn.scanItem')} variant="secondary" size="md" leftIcon="barcode-scan" onPress={vm.scanLine} fullWidth />
            {vm.po.lines.map(l => {
              const st = vm.get(l.itemId);
              const err = vm.lineErrors[l.itemId];
              return (
                <Card key={l.itemId}>
                  <View style={s.row}><AppText variant="h3" style={s.grow}>{l.item?.description}</AppText>{st.ticked ? <Badge label="✓" tone="success" /> : null}</View>
                  <AppText variant="caption" color="textSecondary">{t('inv.grn.lineInfo', { ordered: l.qty, received: l.receivedQty, pending: l.pendingQty })}</AppText>
                  <View style={s.two}>
                    <View style={s.grow}><NumberField label={t('inv.grn.received')} value={st.received} onChange={v => vm.patch(l.itemId, { received: v ?? 0 })} /></View>
                    <View style={s.grow}><NumberField label={t('inv.grn.damaged')} value={st.damaged} onChange={v => vm.patch(l.itemId, { damaged: v ?? 0 })} /></View>
                  </View>
                  <View style={s.two}>
                    <View style={s.grow}><NumberField label={t('inv.grn.short')} value={st.short} onChange={v => vm.patch(l.itemId, { short: v ?? 0 })} /></View>
                    <View style={s.grow}><NumberField label={t('inv.grn.free')} value={st.free} onChange={v => vm.patch(l.itemId, { free: v ?? 0 })} /></View>
                  </View>
                  {l.item?.isSerialized && st.received - st.damaged > 0 ? <SerialEditor serials={st.serials} need={st.received - st.damaged} onAdd={sn => vm.addSerial(l.itemId, sn)} onRemove={sn => vm.removeSerial(l.itemId, sn)} /> : null}
                  {err && err !== 'SERIALS' ? <AppText color="danger">{t(`inv.grnErr.${err}`)}</AppText> : null}
                </Card>
              );
            })}
          </>) : null}
          {vm.step === 2 ? (<>
            <TextField label={t('inv.grn.invoiceNo')} value={vm.invoiceNo} onChangeText={vm.setInvoiceNo} required />
            <PhotoField label={t('inv.grn.photo')} value={vm.photos[0]} onChange={(p: Photo | undefined) => vm.setPhotos(p ? [p, ...vm.photos.slice(1)] : vm.photos.slice(1))} required allowGallery={false} />
            {vm.photos[0] ? <PhotoField label={t('inv.grn.photo2')} value={vm.photos[1]} onChange={(p: Photo | undefined) => vm.setPhotos(p ? [vm.photos[0], p] : [vm.photos[0]])} allowGallery={false} /> : null}
            <TextField label={t('inv.grn.remarks')} value={vm.remarks} onChangeText={vm.setRemarks} multiline />
          </>) : null}
          {vm.error ? <AppText color="danger">{vm.error}</AppText> : null}
          <View style={s.two}>
            {vm.step > 0 ? <View style={s.grow}><Button title={t('inv.grn.back')} variant="secondary" onPress={vm.back} fullWidth /></View> : null}
            <View style={s.grow}>{vm.step < 2 ? <Button title={t('inv.grn.next')} onPress={vm.next} fullWidth /> : <Button title={t('inv.grn.submit')} onPress={vm.submit} loading={vm.submitting} fullWidth />}</View>
          </View>
        </View>
      )}
    </ScreenContainer>
  );
}
