import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { DecisionSheet } from '@/components/approval';
import { AmountText, AppText, Badge, Button } from '@/components/atoms';
import { BottomSheet, Card, ErrorState, KeyValueRow, LoadingState } from '@/components/molecules';
import { NumberField, PhotoField, TextField } from '@/components/inputs';
import { ApprovalStepper, ScreenContainer } from '@/components/organisms';
import { makeStyles } from '@/core/theme';
import { formatDate } from '@/core/utils/date';
import { useTransferDetailViewModel } from '../viewmodels/useTransferViewModels';
import { TRANSFER_TONE } from './TransferScreens';

const useStyles = makeStyles(t => ({
  gap: { gap: t.spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: t.spacing.sm },
  two: { flexDirection: 'row', gap: t.spacing.sm },
  grow: { flex: 1 },
}));

/** inventory.transfer.detail - one screen, the action shown depends on status + role + location. */
export function TransferDetailScreen({ route }: { route: { params: { id: string } } }) {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useTransferDetailViewModel(route.params.id);
  const tr = vm.tr;
  return (
    <ScreenContainer title={tr?.number ?? t('nav.transfers')} onBack={vm.goBack}>
      {vm.loading ? <LoadingState /> : vm.error || !tr ? <ErrorState onRetry={vm.retry} /> : (
        <View style={s.gap}>
          <Card>
            <View style={s.row}><AppText variant="h3">{tr.fromStoreName} → {tr.toStoreName}</AppText><Badge label={t(`inv.tr.status.${tr.status}`)} tone={TRANSFER_TONE[tr.status]} /></View>
            <KeyValueRow label={t('inv.tr.requestedBy')} value={`${tr.requestedByName} · ${formatDate(tr.date)}`} />
            {tr.approvedByName ? <KeyValueRow label={t('inv.tr.approvedBy')} value={tr.approvedByName} /> : null}
            {tr.reason ? <KeyValueRow label={t('inv.tr.reason')} value={tr.reason} /> : null}
            {tr.transporter ? <KeyValueRow label={t('inv.tr.transporter')} value={tr.transporter} /> : null}
            {tr.vehicleNo ? <KeyValueRow label={t('inv.tr.vehicleNo')} value={tr.vehicleNo} /> : null}
            {tr.ewayBillNo ? <KeyValueRow label={t('inv.tr.eway')} value={tr.ewayBillNo} /> : tr.ewayRequired ? <AppText variant="caption" color="warning">{t('inv.tr.ewayPending')}</AppText> : null}
            {tr.returnable ? <KeyValueRow label={t('inv.tr.returnable')} value={tr.returnDueDate ? formatDate(tr.returnDueDate) : ''} /> : null}
            {vm.showAmounts ? <View style={s.row}><AppText>{t('inv.tr.value')}</AppText><AmountText paise={tr.value} bold /></View> : null}
          </Card>
          <Card><ApprovalStepper stages={vm.steps} /></Card>
          <Card>
            {tr.lines.map(l => (
              <View key={l.itemId} style={s.row}>
                <View style={s.grow}><AppText>{l.itemName}</AppText><AppText variant="caption" color="textSecondary">{l.hsn}</AppText></View>
                <AppText bold>{l.qty} {l.unit}</AppText>
              </View>
            ))}
          </Card>
          {tr.discrepancy?.length ? (
            <Card>
              <AppText color="danger" bold>{t('inv.tr.discrepancy')}</AppText>
              {tr.discrepancy.map(d => <AppText key={d.itemId}>{tr.lines.find(l => l.itemId === d.itemId)?.itemName}: {t('inv.tr.short')} {d.shortQty} · {t('inv.tr.damaged')} {d.damagedQty}</AppText>)}
              {tr.receiveRemark ? <AppText variant="caption" color="textSecondary">{tr.receiveRemark}</AppText> : null}
            </Card>
          ) : null}
          {tr.gatePassId ? <Button title={t('inv.gp.view')} variant="secondary" leftIcon="qrcode" onPress={vm.openGatePass} fullWidth /> : null}
          {vm.can.decide ? <Button title={t('inv.tr.decide')} onPress={() => vm.open('decide')} fullWidth /> : null}
          {vm.can.dispatch ? <Button title={t('inv.tr.dispatch')} onPress={() => vm.open('dispatch')} fullWidth /> : null}
          {vm.can.receive ? <Button title={t('inv.tr.receive')} onPress={() => vm.open('receive')} fullWidth /> : null}

          <DecisionSheet
            visible={vm.sheet === 'decide'} onClose={vm.close} title={tr.number} remarkRequiredOn={['REJECT']} submitting={vm.busy}
            summary={<AppText>{tr.fromStoreName} → {tr.toStoreName} · {t('inv.tr.items', { count: tr.lines.length })}</AppText>}
            onSubmit={(a, r) => vm.decide(a, r)}
            labels={{ approve: t('approval.approve'), reject: t('approval.reject'), remark: t('approval.remark'), remarkRequired: t('approval.remarkRequired'), confirmTitle: t('approval.confirmApprove'), confirm: t('approval.approve'), cancel: t('action.cancel') }} />

          <BottomSheet visible={vm.sheet === 'dispatch'} onClose={vm.close} title={t('inv.tr.dispatch')}>
            <View style={s.gap}>
              {tr.lines.map(l => <View key={l.itemId} style={s.row}><AppText>{l.itemName}</AppText><AppText bold>{l.qty} {l.unit}</AppText></View>)}
              {tr.ewayRequired && !tr.ewayBillNo ? <TextField label={t('inv.tr.ewayNo')} value={vm.eway} onChangeText={vm.setEway} required /> : null}
              <PhotoField label={t('inv.tr.loadedPhoto')} value={vm.photo} onChange={vm.setPhoto} required />
              <Button title={t('inv.tr.confirmDispatch')} onPress={vm.doDispatch} loading={vm.busy} fullWidth />
            </View>
          </BottomSheet>

          <BottomSheet visible={vm.sheet === 'receive'} onClose={vm.close} title={t('inv.tr.receive')}>
            <View style={s.gap}>
              {tr.lines.map(l => {
                const st = vm.line(l.itemId, l.qty);
                return (
                  <View key={l.itemId} style={s.gap}>
                    <AppText bold>{l.itemName} · {t('inv.tr.sent')} {l.qty}</AppText>
                    <View style={s.two}>
                      <View style={s.grow}><NumberField label={t('inv.tr.receivedQty')} value={st.received} min={0} max={l.qty} onChange={v => vm.setLine(l.itemId, { received: v ?? 0 }, l.qty)} /></View>
                      <View style={s.grow}><NumberField label={t('inv.tr.damaged')} value={st.damaged} min={0} max={l.qty} onChange={v => vm.setLine(l.itemId, { damaged: v ?? 0 }, l.qty)} /></View>
                    </View>
                    {l.qty - st.received - st.damaged > 0 ? <AppText variant="caption" color="danger">{t('inv.tr.short')}: {l.qty - st.received - st.damaged}</AppText> : null}
                  </View>
                );
              })}
              {vm.discrepancy ? <PhotoField label={t('inv.tr.proofPhoto')} value={vm.photo} onChange={vm.setPhoto} required /> : null}
              <TextField label={t('inv.tr.remark')} value={vm.remark} onChangeText={vm.setRemark} multiline />
              <Button title={t('inv.tr.confirmReceive')} onPress={vm.doReceive} loading={vm.busy} fullWidth />
            </View>
          </BottomSheet>
        </View>
      )}
    </ScreenContainer>
  );
}
