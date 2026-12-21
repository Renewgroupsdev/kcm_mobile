import React from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AmountText, AppText, Button } from '@/components/atoms';
import { BottomSheet, Card, EmptyState, ErrorState, KeyValueRow, LoadingState } from '@/components/molecules';
import { DateField } from '@/components/inputs';
import { ScreenContainer } from '@/components/organisms';
import { makeStyles } from '@/core/theme';
import { formatDate } from '@/core/utils/date';
import { ChipStrip } from '../components/HistoryParts';
import { useLedgerViewModel } from '../viewmodels/useFinanceViewModels';

const useStyles = makeStyles(t => ({
  gap: { gap: t.spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ent: { paddingVertical: t.spacing.sm, borderBottomWidth: 1, borderBottomColor: t.colors.border },
}));

/** accounts.ledger - pick a ledger, date range, rows with running balance (Dr/Cr), voucher detail, Share as PDF. */
export function LedgerScreen({ route }: { route?: { params?: { id?: string; type?: string; from?: string; to?: string } } }) {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useLedgerViewModel(route?.params);
  const st = vm.statement;
  return (
    <ScreenContainer title={st?.ledger.name ?? t('ledger.title')} onBack={vm.id ? vm.back : vm.goBack} headerRight={st ? <Button title={t('ledger.share')} variant="ghost" leftIcon="share-variant" onPress={vm.sharePdf} /> : undefined}>
      {!vm.id ? (
        <View style={s.gap}>
          <ChipStrip allLabel={t('filter.all')} value={vm.type} onChange={vm.setType} options={vm.types.map(k => ({ key: k, label: t(`ledger.type.${k}`) }))} />
          {vm.listLoading ? <LoadingState /> : vm.ledgers.length === 0 ? <EmptyState icon="book-open-variant" title={t('ledger.none')} /> : vm.ledgers.map(l => (
            <Card key={l.id} onPress={() => vm.pick(l.id)}>
              <View style={s.row}><AppText variant="h3">{l.name}</AppText><AppText variant="caption" color="textSecondary">{t(`ledger.type.${l.kind}`, { defaultValue: l.kind })}</AppText></View>
              <View style={s.row}><AppText variant="caption">{l.count} {t('ledger.entries')}</AppText><AppText bold>{l.side ? <><AmountText paise={Math.abs(l.balance)} sensitive /> {l.side}</> : '-'}</AppText></View>
            </Card>
          ))}
        </View>
      ) : (
        <View style={s.gap}>
          <DateField label={t('finance.from')} value={vm.from} onChange={v => vm.setFrom(v?.slice(0, 10))} />
          <DateField label={t('finance.to')} value={vm.to} onChange={v => vm.setTo(v?.slice(0, 10))} />
          {vm.loading ? <LoadingState /> : vm.error || !st ? <ErrorState onRetry={vm.refetch} /> : (<>
            <Card>
              <View style={s.row}><AppText>{t('ledger.opening')}</AppText><View style={s.row}><AmountText paise={Math.abs(st.opening)} sensitive /><AppText> {st.opening >= 0 ? 'Dr' : 'Cr'}</AppText></View></View>
              {st.rows.length === 0 ? <AppText color="textSecondary">{t('ledger.noEntries')}</AppText> : null}
              {st.rows.map(r => (
                <Pressable key={r.id} style={s.ent} onPress={() => vm.openVoucher(r)}>
                  <View style={s.row}><AppText variant="caption" color="textSecondary">{formatDate(r.date)} · {r.voucherNo}</AppText><AppText variant="caption">{r.debit ? 'Dr' : 'Cr'}</AppText></View>
                  <AppText numberOfLines={1}>{r.description}</AppText>
                  <View style={s.row}><AmountText paise={r.debit || r.credit} sensitive /><View style={s.row}><AmountText paise={Math.abs(r.balance)} sensitive bold /><AppText variant="caption"> {r.side}</AppText></View></View>
                </Pressable>
              ))}
              <View style={s.row}><AppText bold>{t('ledger.closing')}</AppText><View style={s.row}><AmountText paise={Math.abs(st.closing)} sensitive bold /><AppText bold> {st.closing >= 0 ? 'Dr' : 'Cr'}</AppText></View></View>
            </Card>
            <Card>
              <View style={s.row}><AppText variant="caption">{t('ledger.totalDr')}</AppText><AmountText paise={st.totals.debit} sensitive /></View>
              <View style={s.row}><AppText variant="caption">{t('ledger.totalCr')}</AppText><AmountText paise={st.totals.credit} sensitive /></View>
            </Card>
          </>)}
        </View>
      )}
      <BottomSheet visible={!!vm.voucher} onClose={vm.closeVoucher} title={vm.voucher?.voucherNo ?? ''}>
        {vm.voucher ? (<>
          <KeyValueRow label={t('ledger.date')} value={formatDate(vm.voucher.date)} />
          <KeyValueRow label={t('ledger.particulars')} value={vm.voucher.description} />
          {vm.voucher.category ? <KeyValueRow label={t('ledger.category')} value={t(`ledger.cat.${vm.voucher.category}`, { defaultValue: vm.voucher.category })} /> : null}
          <View style={s.row}><AppText>{t('ledger.debit')}</AppText><AmountText paise={vm.voucher.debit} sensitive /></View>
          <View style={s.row}><AppText>{t('ledger.credit')}</AppText><AmountText paise={vm.voucher.credit} sensitive /></View>
        </>) : null}
      </BottomSheet>
    </ScreenContainer>
  );
}
