import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AmountText, AppText, Badge, Button, Switch } from '@/components/atoms';
import { Card, EmptyState, ErrorState, LoadingState, TabBarTop } from '@/components/molecules';
import { DateField, NumberField, SearchBar, SelectField, TextField } from '@/components/inputs';
import { ScreenContainer } from '@/components/organisms';
import { makeStyles } from '@/core/theme';
import { formatDate } from '@/core/utils/date';
import { TransferStatus } from '@/domain/models';
import { useTransferCreateViewModel, useTransferListViewModel } from '../viewmodels/useTransferViewModels';

const useStyles = makeStyles(t => ({
  gap: { gap: t.spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: t.spacing.sm },
  grow: { flex: 1 },
  banner: { borderColor: t.colors.warning, borderWidth: 1, borderRadius: t.radius.md, padding: t.spacing.md },
}));

export const TRANSFER_TONE: Record<TransferStatus, 'warning' | 'info' | 'success' | 'danger' | 'neutral'> = {
  REQUESTED: 'warning', APPROVED: 'info', DISPATCHED: 'info', IN_TRANSIT: 'info', COMPLETED: 'success', REJECTED: 'danger',
};
const SEGMENTS = ['TO_DISPATCH', 'INCOMING', 'MINE', 'ALL'] as const;

/** inventory.transfers - To dispatch | Incoming | My requests | All. */
export function TransferListScreen() {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useTransferListViewModel();
  return (
    <ScreenContainer title={t('nav.transfers')} refreshing={vm.refreshing} onRefresh={vm.refetch}>
      <View style={s.gap}>
        <TabBarTop activeKey={vm.segment} onChange={k => vm.setSegment(k as typeof vm.segment)}
          tabs={SEGMENTS.map(k => ({ key: k, label: `${t(`inv.tr.seg.${k}`)}${vm.counts[k] && k !== 'ALL' ? ` (${vm.counts[k]})` : ''}` }))} />
        {vm.canRequest ? <Button title={t('inv.tr.new')} leftIcon="plus" onPress={vm.create} fullWidth /> : null}
        {vm.loading ? <LoadingState /> : vm.error ? <ErrorState onRetry={vm.refetch} /> : vm.rows.length === 0 ? <EmptyState icon="swap-horizontal" title={t('inv.tr.empty')} /> : vm.rows.map(r => (
          <Card key={r.id} onPress={() => vm.open(r.id)}>
            <View style={s.row}><AppText variant="h3">{r.number}</AppText><Badge label={t(`inv.tr.status.${r.status}`)} tone={TRANSFER_TONE[r.status]} /></View>
            <AppText>{r.fromStoreName} → {r.toStoreName}</AppText>
            <View style={s.row}>
              <AppText variant="caption" color="textSecondary">{formatDate(r.date)} · {t('inv.tr.items', { count: r.lines.length })}</AppText>
              {vm.showAmounts ? <AmountText paise={r.value} bold /> : null}
            </View>
            <View style={s.row}>
              {r.returnable ? <Badge label={t('inv.tr.returnable')} tone="neutral" /> : <View />}
              {r.ewayBillNo ? <AppText variant="caption">{t('inv.tr.eway')}: {r.ewayBillNo}</AppText> : null}
            </View>
            {r.pass ? <AppText variant="caption" color={r.pass.expired ? 'danger' : 'textSecondary'}>{r.pass.expired ? t('inv.gp.expired') : t('inv.gp.hoursLeft', { n: r.pass.hoursLeft })}</AppText> : null}
          </Card>
        ))}
      </View>
    </ScreenContainer>
  );
}

/** inventory.transfer.create - lines by scan/search, qty checked against the from-location, live e-way banner. */
export function TransferCreateScreen() {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useTransferCreateViewModel();
  return (
    <ScreenContainer title={t('inv.tr.new')} onBack={vm.goBack}>
      <View style={s.gap}>
        <SelectField label={t('inv.tr.from')} value={vm.from} onChange={vm.changeFrom} options={vm.fromOptions} required error={vm.errors.from} />
        <SelectField label={t('inv.tr.to')} value={vm.toStoreId} onChange={vm.setTo} options={vm.toOptions} required error={vm.errors.to} />
        <View style={s.row}>
          <View style={s.grow}><SearchBar value={vm.search} onChangeText={vm.setSearch} placeholder={t('inv.tr.search')} /></View>
          <Button title={t('inv.scanShort')} leftIcon="barcode-scan" size="md" variant="secondary" onPress={vm.scan} />
        </View>
        {vm.results.map(i => (
          <Card key={i.id} onPress={() => vm.addItem(i)}><AppText>{i.description}</AppText><AppText variant="caption" color="textSecondary">{i.code}</AppText></Card>
        ))}
        {vm.errors.lines ? <AppText color="danger">{vm.errors.lines}</AppText> : null}
        {vm.lines.map(l => (
          <Card key={l.item.id}>
            <View style={s.row}><AppText variant="h3" >{l.item.description}</AppText><Button title={t('inv.grn.remove')} size="md" variant="ghost" onPress={() => vm.remove(l.item.id)} /></View>
            <NumberField label={t('inv.qty')} value={l.qty} onChange={q => vm.setQty(l.item.id, q)} min={1} error={vm.errors[l.item.id]}
              helper={l.available !== undefined ? t('inv.tr.available', { n: l.available, unit: l.item.unit }) : undefined} />
          </Card>
        ))}
        <View style={s.row}><AppText>{t('inv.tr.returnableQ')}</AppText><Switch value={vm.returnable} onValueChange={vm.setReturnable} /></View>
        {vm.returnable ? <DateField label={t('inv.tr.dueDate')} value={vm.returnDueDate} onChange={vm.setDue} required error={vm.errors.due} /> : null}
        <TextField label={t('inv.tr.transporter')} value={vm.transporter} onChangeText={vm.setTransporter} />
        <TextField label={t('inv.tr.vehicleNo')} value={vm.vehicleNo} onChangeText={vm.setVehicleNo} autoCapitalize="characters" />
        <TextField label={t('inv.tr.reason')} value={vm.reason} onChangeText={vm.setReason} multiline />
        {vm.lines.length ? <View style={s.row}><AppText variant="h3">{t('inv.tr.value')}</AppText><AmountText paise={vm.value} bold variant="h3" /></View> : null}
        {vm.needsEway ? <View style={s.banner}><AppText color="warning" bold>{t('inv.tr.ewayBanner')}</AppText></View> : null}
        <Button title={t('inv.tr.send')} onPress={vm.submit} loading={vm.submitting} fullWidth />
      </View>
    </ScreenContainer>
  );
}
