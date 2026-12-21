import React from 'react';
import { FlatList, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AmountText, AppText, IconButton } from '@/components/atoms';
import { Card, EmptyState, ErrorState, FilterBar, LoadingState } from '@/components/molecules';
import { TextField } from '@/components/inputs';
import { ScreenContainer } from '@/components/organisms';
import { makeStyles } from '@/core/theme';
import { CALL_FILTERS, CallSort } from '@/domain/rules';
import { CallListRow } from '../components';
import { useCallListViewModel } from '../viewmodels/useCallListViewModel';

const useStyles = makeStyles(t => ({
  list: { padding: t.spacing.lg, paddingTop: 0 },
  head: { padding: t.spacing.lg, paddingBottom: 0 },
  sum: { flexDirection: 'row', justifyContent: 'space-between', marginTop: t.spacing.sm },
  cell: { alignItems: 'flex-start' },
  space: { height: t.spacing.sm },
}));

const SORTS: CallSort[] = ['OVERDUE', 'AMOUNT', 'NAME'];

/** accounts.calllist - who to call today, how much is due now. */
export function CallListScreen() {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useCallListViewModel();
  const nextSort = () => vm.setSort(SORTS[(SORTS.indexOf(vm.sort) + 1) % SORTS.length]);
  return (
    <ScreenContainer
      title={t('nav.callList')} scroll={false}
      headerRight={<IconButton icon="phone-clock" accessibilityLabel={t('followup.callbacks')} onPress={vm.openCallbacks} color="white" />}>
      {vm.loading ? <LoadingState /> : vm.error ? <ErrorState onRetry={vm.refresh} /> : (
        <FlatList
          data={vm.items} keyExtractor={i => i.customerId} contentContainerStyle={s.list}
          refreshing={vm.refreshing} onRefresh={vm.refresh}
          ListHeaderComponent={(
            <View>
              <Card>
                <View style={s.sum}>
                  <View style={s.cell}>
                    <AppText variant="caption" color="textSecondary">{t('followup.totalDueNow')}</AppText>
                    <AmountText paise={vm.summary.totalDueNow} variant="h2" sensitive bold />
                  </View>
                  <View style={s.cell}>
                    <AppText variant="caption" color="textSecondary">{t('followup.customers')}</AppText>
                    <AppText variant="h2">{vm.summary.customers}</AppText>
                  </View>
                  <View style={s.cell}>
                    <AppText variant="caption" color="textSecondary">{t('followup.calledCount')}</AppText>
                    <AppText variant="h2">{vm.summary.called}/{vm.summary.customers}</AppText>
                  </View>
                </View>
              </Card>
              <View style={s.space} />
              <TextField value={vm.search} onChangeText={vm.setSearch} placeholder={t('followup.search')} accessibilityLabel={t('followup.search')} />
              <FilterBar
                options={CALL_FILTERS.map(f => ({ value: f, label: t(`followup.filter.${f}`) }))} value={vm.filter}
                onChange={v => vm.setFilter(v as typeof vm.filter)} onSortPress={nextSort} sortLabel={t(`followup.sort.${vm.sort}`)} />
            </View>
          )}
          ListEmptyComponent={<EmptyState icon="phone-check" title={t('followup.empty')} />}
          renderItem={({ item }) => (
            <CallListRow item={item} onOpen={() => vm.openCustomer(item.customerId)} onCall={() => vm.call(item)} onWhatsApp={() => vm.whatsapp(item.phone)} />
          )}
        />
      )}
    </ScreenContainer>
  );
}
