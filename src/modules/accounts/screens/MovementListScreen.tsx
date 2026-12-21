import React from 'react';
import { FlatList, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AmountText, AppText, Badge, StatusPill } from '@/components/atoms';
import { Card, EmptyState, ErrorState, FilterBar, LoadingState } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { makeStyles } from '@/core/theme';
import { formatDate, formatDateTime } from '@/core/utils/date';
import { useMovementListViewModel } from '../viewmodels/useMovementListViewModel';

const useStyles = makeStyles(t => ({
  list: { padding: t.spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tags: { flexDirection: 'row', gap: t.spacing.sm, marginTop: t.spacing.sm, alignItems: 'center' },
  card: { marginBottom: t.spacing.md },
}));

/** accounts.movements - machinery movements: Awaiting MD approval | In transit | Arrived | All. */
export function MovementListScreen() {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useMovementListViewModel();
  return (
    <ScreenContainer title={t('nav.movements')} scroll={false}>
      {vm.loading ? <LoadingState /> : vm.error ? <ErrorState onRetry={vm.refetch} /> : (
        <FlatList
          data={vm.items} keyExtractor={m => m.id} contentContainerStyle={s.list} refreshing={vm.refreshing} onRefresh={vm.refetch}
          ListHeaderComponent={<FilterBar value={vm.segment} onChange={v => vm.setSegment(v as typeof vm.segment)} options={vm.segments.map(k => ({ value: k, label: `${t(`movement.seg.${k}`)} (${vm.counts[k]})` }))} />}
          ListEmptyComponent={<EmptyState icon="truck-fast-outline" title={t('movement.empty')} />}
          renderItem={({ item: m }) => (
            <Card style={s.card} onPress={() => vm.open(m.id)} accessibilityLabel={m.vehicleName}>
              <View style={s.row}><AppText variant="h3">{m.vehicleName}</AppText><StatusPill status={m.status} label={t(`movement.status.${m.status}`)} /></View>
              <AppText variant="caption" color="textSecondary">{t(`movement.reason.${m.reason}`)} · {formatDate(m.date)}</AppText>
              <AppText variant="body">{m.fromPlace} → {m.toPlace}</AppText>
              <View style={s.tags}>
                <Badge label={t(`movement.process.${m.process}`)} tone={m.process === 'SPECIAL' ? 'primary' : m.process === 'NORMAL' ? 'info' : 'neutral'} />
                <AmountText paise={m.value} variant="caption" sensitive />
              </View>
              {m.ewayBillNo ? (
                <AppText variant="caption" color={vm.expiringSoon(m) ? 'danger' : 'textSecondary'}>
                  {t('movement.eway')} {m.ewayBillNo}{m.ewayValidUntil ? ` · ${t('movement.validTill')} ${formatDateTime(m.ewayValidUntil)}` : ''}
                </AppText>
              ) : null}
            </Card>
          )}
        />
      )}
    </ScreenContainer>
  );
}
