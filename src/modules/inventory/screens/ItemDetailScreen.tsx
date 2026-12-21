import React from 'react';
import { Image, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AmountText, AppText, Badge, Button } from '@/components/atoms';
import { Card, ErrorState, KeyValueRow, LoadingState, SectionHeader, Timeline } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { makeStyles } from '@/core/theme';
import { formatDate, formatDateTime } from '@/core/utils/date';
import { useItemDetailViewModel } from '../viewmodels/useStockViewModels';

const useStyles = makeStyles(t => ({
  gap: { gap: t.spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  mine: { backgroundColor: t.colors.infoBg, borderRadius: t.radius.sm, paddingHorizontal: t.spacing.sm },
  img: { width: '100%', height: 140, borderRadius: 8 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm },
}));

/** inventory.item.detail - item card, stock by location, who holds it, history, actions by permission. */
export function ItemDetailScreen({ route }: { route: { params: { code: string } } }) {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useItemDetailViewModel(route.params.code);
  const d = vm.data;
  return (
    <ScreenContainer title={d?.item.description ?? t('nav.stock')} subtitle={d?.item.code} onBack={vm.goBack}>
      {vm.loading ? <LoadingState /> : vm.error || !d ? <ErrorState onRetry={vm.retry} /> : (
        <View style={s.gap}>
          <Card>
            {d.item.imageUri ? <Image source={{ uri: d.item.imageUri }} style={s.img} /> : null}
            <KeyValueRow label={t('inv.category')} value={d.item.category} />
            <KeyValueRow label={t('inv.unit')} value={d.item.unit} />
            <KeyValueRow label="HSN" value={d.item.hsn} />
            {d.item.serialNo ? <KeyValueRow label={t('inv.serial')} value={d.item.serialNo} /> : null}
            {d.item.assetCode ? <KeyValueRow label={t('inv.asset')} value={d.item.assetCode} /> : null}
            {vm.canSeeRate ? <View style={s.row}><AppText variant="caption" color="textSecondary">{t('inv.rate')}</AppText><AmountText paise={d.item.rate} sensitive /></View> : null}
          </Card>
          <View style={s.actions}>
            {vm.canIssue ? <Button title={t('inv.issue')} leftIcon="arrow-up-bold" size="md" onPress={vm.issue} /> : null}
            {vm.canReturn ? <Button title={t('inv.return')} leftIcon="arrow-down-bold" size="md" variant="secondary" onPress={vm.returnItem} /> : null}
            {vm.canTransfer ? <Button title={t('nav.transfers')} leftIcon="swap-horizontal" size="md" variant="secondary" onPress={vm.transfer} /> : null}
            {vm.canReturn ? <Button title={t('inv.reportLost')} leftIcon="alert-octagon" size="md" variant="ghost" onPress={vm.reportLost} /> : null}
          </View>
          <SectionHeader title={t('inv.stockByLocation')} />
          <Card>
            {d.stock.map(st => (
              <View key={st.storeId} style={s.row}>
                <AppText style={st.inScope ? s.mine : undefined} bold={st.inScope}>{st.storeName}</AppText>
                <AppText bold>{st.qty} {d.item.unit}</AppText>
              </View>
            ))}
            <View style={s.row}><AppText color="textSecondary">{t('inv.inTransit')}</AppText><AppText>{d.inTransit} {d.item.unit}</AppText></View>
          </Card>
          {d.holders.length ? <SectionHeader title={t('inv.whoHolds')} /> : null}
          {d.holders.map(h => (
            <Card key={`${h.target.type}${h.target.id}`}>
              <View style={s.row}><AppText variant="h3">{h.targetName}</AppText><Badge label={`${h.qty}`} tone="info" /></View>
              <AppText variant="caption" color="textSecondary">{t(`inv.target.${h.target.type}`)} · {t('inv.since')} {formatDate(h.since)}</AppText>
              {h.expectedReturnDate ? <AppText variant="caption" color="warning">{t('inv.returnBy', { date: formatDate(h.expectedReturnDate) })}</AppText> : null}
            </Card>
          ))}
          <SectionHeader title={t('inv.history')} />
          {d.history.length === 0 ? <AppText color="textSecondary">{t('inv.noHistory')}</AppText> : (
            <Timeline entries={d.history.slice(0, 15).map(h => ({
              title: `${t(`inv.ev.${h.type}`)} · ${h.qty}${h.detail ? ` · ${h.detail}` : ''}`,
              subtitle: [h.by, h.where].filter(Boolean).join(' · '),
              time: formatDateTime(h.date), state: 'done' as const,
            }))} />
          )}
        </View>
      )}
    </ScreenContainer>
  );
}
