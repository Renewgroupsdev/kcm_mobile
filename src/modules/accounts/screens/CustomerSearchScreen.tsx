import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AmountText, AppText, Badge } from '@/components/atoms';
import { Card, EmptyState, ErrorState, LoadingState } from '@/components/molecules';
import { SearchBar } from '@/components/inputs';
import { ScreenContainer } from '@/components/organisms';
import { makeStyles } from '@/core/theme';
import { useCustomerSearchViewModel } from '../viewmodels/useCustomerViewModels';

const useStyles = makeStyles(t => ({
  item: { marginBottom: t.spacing.sm, gap: 2 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
}));

/** accounts.customers - search by name, GSTIN, phone or project site. */
export function CustomerSearchScreen() {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useCustomerSearchViewModel();
  return (
    <ScreenContainer title={t('nav.customers')} refreshing={vm.refreshing} onRefresh={vm.refetch}>
      <SearchBar value={vm.search} onChangeText={vm.setSearch} placeholder={t('cust.searchHint')} debounceMs={300} />
      {vm.loading ? <LoadingState /> : vm.error ? <ErrorState onRetry={vm.refetch} /> : vm.items.length === 0 ? <EmptyState icon="account-search" title={t('cust.none')} /> : vm.items.map(c => (
        <Card key={c.id} style={s.item} onPress={() => vm.open(c.id)}>
          <View style={s.row}><AppText variant="h3">{c.name}</AppText><Badge label={t('cust.sitesRunning', { count: c.runningSites })} tone={c.runningSites ? 'success' : 'neutral'} /></View>
          <AppText variant="caption" color="textSecondary">{c.gstin} · {c.phone}</AppText>
          {c.totalPending !== undefined ? <AmountText paise={c.totalPending} sensitive color={c.overdue ? 'danger' : 'textPrimary'} bold /> : null}
          {c.lastCallRemark ? <AppText variant="caption" color="textSecondary" numberOfLines={1}>{c.lastCallRemark}</AppText> : null}
        </Card>
      ))}
    </ScreenContainer>
  );
}
