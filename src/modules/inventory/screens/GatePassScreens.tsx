import React from 'react';
import { View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { useTranslation } from 'react-i18next';
import { DecisionSheet } from '@/components/approval';
import { AmountText, AppText, Badge, Button } from '@/components/atoms';
import { BottomSheet, Card, EmptyState, ErrorState, KeyValueRow, LoadingState } from '@/components/molecules';
import { TextField } from '@/components/inputs';
import { ScreenContainer } from '@/components/organisms';
import { makeStyles } from '@/core/theme';
import { formatDate, formatDateTime } from '@/core/utils/date';
import { ChipStrip } from '@/modules/accounts/components/HistoryParts';
import { useGatePassViewModel, usePrDetailViewModel, useRepairsViewModel, useReturnablesViewModel } from '../viewmodels/useGatePassViewModels';

const useStyles = makeStyles(t => ({
  gap: { gap: t.spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: t.spacing.sm },
  grow: { flex: 1 },
  dim: { opacity: 0.55 },
  qr: { alignItems: 'center', padding: t.spacing.lg, backgroundColor: '#FFFFFF', borderRadius: t.radius.md },
  mark: { position: 'absolute', top: '40%', alignSelf: 'center', transform: [{ rotate: '-20deg' }], borderWidth: 4, borderColor: t.colors.textSecondary, paddingHorizontal: t.spacing.lg, opacity: 0.6 },
}));

/** inventory.gatepass.view - QR holds the gate pass id; EXPIRED passes are greyed with a watermark. */
export function GatePassScreen({ route }: { route: { params: { id: string } } }) {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useGatePassViewModel(route.params.id);
  const g = vm.g;
  return (
    <ScreenContainer title={g?.number ?? t('inv.gp.title')} onBack={vm.goBack}>
      {vm.loading ? <LoadingState /> : vm.error || !g ? <ErrorState onRetry={vm.retry} /> : (
        <View style={[s.gap, g.expired ? s.dim : null]}>
          <Card>
            <View style={s.row}><AppText variant="h3">{g.number}</AppText><Badge label={g.transfer.returnable ? t('inv.tr.returnable') : t('inv.gp.nonReturnable')} tone="neutral" /></View>
            <KeyValueRow label={t('inv.gp.issued')} value={formatDateTime(g.issuedAt)} />
            <KeyValueRow label={t('inv.gp.validUntil')} value={formatDateTime(g.validUntil)} />
            <KeyValueRow label={t('inv.tr.from')} value={g.transfer.fromStoreName} />
            <KeyValueRow label={t('inv.tr.to')} value={g.transfer.toStoreName} />
            {g.transfer.transporter ? <KeyValueRow label={t('inv.tr.transporter')} value={g.transfer.transporter} /> : null}
            {g.transfer.vehicleNo ? <KeyValueRow label={t('inv.tr.vehicleNo')} value={g.transfer.vehicleNo} /> : null}
            {g.ewayBillNo ? <KeyValueRow label={t('inv.tr.eway')} value={g.ewayBillNo} /> : null}
          </Card>
          <Card>
            {g.transfer.lines.map(l => (
              <View key={l.itemId} style={s.row}>
                <View style={s.grow}><AppText>{l.itemName}</AppText><AppText variant="caption" color="textSecondary">{t('inv.gp.hsn')} {l.hsn}</AppText></View>
                <View><AppText bold>{l.qty} {l.unit}</AppText>{vm.showValue ? <AmountText paise={l.qty * l.rate} variant="caption" /> : null}</View>
              </View>
            ))}
          </Card>
          <View style={s.qr}><QRCode value={g.id} size={180} /></View>
          {g.expired ? <View style={s.mark} pointerEvents="none"><AppText variant="h1" color="textSecondary">{t('inv.gp.expired')}</AppText></View> : <AppText variant="caption" color="textSecondary">{t('inv.gp.hoursLeft', { n: vm.state?.hoursLeft ?? 0 })}</AppText>}
          <Button title={t('inv.gp.share')} leftIcon="share-variant" onPress={vm.share} fullWidth />
          <Button title={t('inv.gp.openTransfer')} variant="ghost" onPress={vm.openTransfer} fullWidth />
        </View>
      )}
    </ScreenContainer>
  );
}

/** inventory.returnables - overdue returnables with red days, Remind + Call. */
export function ReturnablesScreen() {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useReturnablesViewModel();
  return (
    <ScreenContainer title={t('inv.ret.title')} refreshing={vm.refreshing} onRefresh={vm.refetch}>
      <View style={s.gap}>
        {vm.loading ? <LoadingState /> : vm.error ? <ErrorState onRetry={vm.refetch} /> : vm.rows.length === 0 ? <EmptyState icon="check-circle-outline" title={t('inv.ret.none')} /> : vm.rows.map(r => (
          <Card key={`${r.kind}-${r.id}`}>
            <View style={s.row}><AppText variant="h3">{r.itemName} × {r.qty}</AppText><Badge label={t('inv.ret.daysOverdue', { n: r.daysOverdue })} tone="danger" /></View>
            <AppText variant="caption" color="textSecondary">{r.holder} · {t('inv.ret.expected')} {formatDate(r.expectedDate)}</AppText>
            <View style={s.row}>
              <View style={s.grow}><Button title={t('inv.ret.remind')} size="md" variant="secondary" leftIcon="bell-outline" onPress={() => vm.remind(r.id, r.itemName, r.holder)} fullWidth /></View>
              {r.phone ? <View style={s.grow}><Button title={t('inv.ret.call')} size="md" leftIcon="phone" onPress={() => vm.call(r.phone as string)} fullWidth /></View> : null}
            </View>
          </Card>
        ))}
      </View>
    </ScreenContainer>
  );
}

/** inventory.repairs - items out for repair; mark received back / replaced. */
export function RepairsScreen() {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useRepairsViewModel();
  return (
    <ScreenContainer title={t('inv.rep.title')} refreshing={vm.refreshing} onRefresh={vm.refetch}>
      <View style={s.gap}>
        {vm.loading ? <LoadingState /> : vm.error ? <ErrorState onRetry={vm.refetch} /> : vm.rows.length === 0 ? <EmptyState icon="wrench" title={t('inv.rep.none')} /> : vm.rows.map(r => (
          <Card key={r.id}>
            <View style={s.row}><AppText variant="h3">{r.itemName}</AppText><Badge label={t('inv.rep.status.SENT')} tone="warning" /></View>
            {r.serialNo ? <KeyValueRow label={t('inv.rep.serial')} value={r.serialNo} /> : null}
            <KeyValueRow label={t('inv.rep.sentBy')} value={r.reportedByName ?? '-'} />
            <KeyValueRow label={t('inv.rep.approvedBy')} value={r.approvedByName ?? '-'} />
            <KeyValueRow label={t('inv.rep.sentOn')} value={formatDate(r.sentOn)} />
            {r.vendorName ? <KeyValueRow label={t('inv.rep.vendor')} value={r.vendorName} /> : null}
            {vm.canAct ? <Button title={t('inv.rep.markReceived')} size="md" onPress={() => vm.open(r.id)} fullWidth /> : null}
          </Card>
        ))}
        <BottomSheet visible={!!vm.row} onClose={vm.close} title={vm.row?.itemName}>
          <View style={s.gap}>
            <ChipStrip value={vm.status} onChange={k => vm.setStatus((k ?? 'RECEIVED_BACK') as typeof vm.status)} options={[{ key: 'RECEIVED_BACK', label: t('inv.rep.receivedBack') }, { key: 'REPLACED', label: t('inv.rep.replaced') }]} />
            {vm.status === 'REPLACED' ? (
              <>
                <TextField label={t('inv.rep.oldPart')} value={vm.oldPartNo} onChangeText={vm.setOld} autoCapitalize="characters" required />
                <TextField label={t('inv.rep.newPart')} value={vm.newPartNo} onChangeText={vm.setNew} autoCapitalize="characters" required />
                {vm.isBattery ? <TextField label={t('inv.rep.battery')} value={vm.battery} onChangeText={vm.setBattery} autoCapitalize="characters" required /> : null}
              </>
            ) : null}
            <TextField label={t('inv.rep.warranty')} value={vm.warranty} onChangeText={vm.setWarranty} />
            {vm.formError ? <AppText color="danger">{vm.formError}</AppText> : null}
            <Button title={t('inv.rep.save')} onPress={vm.submit} loading={vm.submitting} fullWidth />
          </View>
        </BottomSheet>
      </View>
    </ScreenContainer>
  );
}

/** inventory.pr.detail - a purchase request with approve / reject. */
export function PrDetailScreen({ route }: { route: { params: { id: string } } }) {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = usePrDetailViewModel(route.params.id);
  const pr = vm.pr;
  return (
    <ScreenContainer title={pr?.number ?? t('nav.purchase')} onBack={vm.goBack}>
      {vm.loading ? <LoadingState /> : vm.error || !pr ? <ErrorState onRetry={vm.retry} /> : (
        <View style={s.gap}>
          <Card>
            <View style={s.row}><AppText variant="h3">{pr.itemName}</AppText><Badge label={t(`status.${pr.status}`, { defaultValue: pr.status })} tone={pr.status === 'APPROVED' ? 'success' : pr.status === 'REJECTED' ? 'danger' : 'warning'} /></View>
            <KeyValueRow label={t('inv.qty')} value={String(pr.qty)} />
            <KeyValueRow label={t('inv.reason')} value={pr.reason} />
            <KeyValueRow label={t('inv.pr.required')} value={formatDate(pr.requiredDate)} />
            {pr.priority ? <KeyValueRow label={t('inv.pr.priorityLabel')} value={pr.priority} /> : null}
            {pr.decisionRemark ? <KeyValueRow label={t('approval.remark')} value={pr.decisionRemark} /> : null}
          </Card>
          {vm.canDecide ? <Button title={t('inv.tr.decide')} onPress={vm.openSheet} fullWidth /> : null}
          <DecisionSheet visible={vm.sheet} onClose={vm.closeSheet} title={pr.number} remarkRequiredOn={['REJECT']} submitting={vm.submitting}
            summary={<AppText>{pr.itemName} × {pr.qty}</AppText>} onSubmit={vm.submit}
            labels={{ approve: t('approval.approve'), reject: t('approval.reject'), remark: t('approval.remark'), remarkRequired: t('approval.remarkRequired'), confirmTitle: t('approval.confirmApprove'), confirm: t('approval.approve'), cancel: t('action.cancel') }} />
        </View>
      )}
    </ScreenContainer>
  );
}
