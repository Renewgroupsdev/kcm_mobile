import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Badge } from '@/components/atoms';
import { Card, EmptyState, ErrorState, LoadingState } from '@/components/molecules';
import { SearchBar } from '@/components/inputs';
import { ScreenContainer } from '@/components/organisms';
import { makeStyles } from '@/core/theme';
import { ChipStrip } from '@/modules/accounts/components/HistoryParts';
import { StockChip, useStockViewModel } from '../viewmodels/useStockViewModels';

const useStyles = makeStyles(t => ({
  gap: { gap: t.spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
}));
const CHIPS: StockChip[] = ['LOW', 'OUT', 'IDLE'];

/** inventory.stock - searchable stock list; chips Low / Out / Idle; store + category filters. */
export function StockScreen() {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useStockViewModel();
  return (
    <ScreenContainer title={t('nav.stock')} refreshing={vm.refreshing} onRefresh={vm.refetch}>
      <View style={s.gap}>
        <SearchBar value={vm.search} onChangeText={vm.setSearch} placeholder={t('inv.searchHint')} debounceMs={300} />
        <ChipStrip allLabel={t('filter.all')} value={vm.chip === 'ALL' ? undefined : vm.chip} onChange={k => vm.setChip((k ?? 'ALL') as StockChip)} options={CHIPS.map(c => ({ key: c, label: t(`inv.chip.${c}`) }))} />
        <ChipStrip allLabel={t('inv.allStores')} value={vm.storeId} onChange={vm.setStoreId} options={vm.stores.map(x => ({ key: x.value, label: x.label }))} />
        <ChipStrip allLabel={t('inv.allCategories')} value={vm.category} onChange={vm.setCategory} options={vm.categories.map(c => ({ key: c, label: c }))} />
        {vm.loading ? <LoadingState /> : vm.error ? <ErrorState onRetry={vm.refetch} /> : vm.items.length === 0 ? <EmptyState icon="warehouse" title={t('inv.noItems')} /> : vm.items.map(i => {
          const b = vm.badge(i);
          return (
            <Card key={i.id} onPress={() => vm.open(i)}>
              <View style={s.row}><AppText variant="h3" style={{ flex: 1 }} numberOfLines={1}>{i.description}</AppText>{b !== 'OK' ? <Badge label={t(`inv.chip.${b}`)} tone={b === 'OUT' ? 'danger' : 'warning'} /> : null}</View>
              <AppText variant="caption" color="textSecondary">{i.code} · {i.category}</AppText>
              <View style={s.row}>
                <AppText>{t('inv.availableMine')}: <AppText bold>{i.available} {i.unit}</AppText></AppText>
                <AppText variant="caption" color="textSecondary">{t('inv.totalAll')}: {i.totalStock}</AppText>
              </View>
            </Card>
          );
        })}
      </View>
    </ScreenContainer>
  );
}
