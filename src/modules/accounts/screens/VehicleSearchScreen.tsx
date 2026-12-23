import React from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Icon } from '@/components/atoms';
import { EmptyState, ErrorState, LoadingState } from '@/components/molecules';
import { SearchBar } from '@/components/inputs';
import { ScreenContainer } from '@/components/organisms';
import { makeStyles, useTheme } from '@/core/theme';
import { FilterSheet, StatusTiles, VehicleCard } from '../components/VehicleParts';
import { useVehicleSearchViewModel, VEHICLE_TYPES } from '../viewmodels/useVehicleViewModels';

const useStyles = makeStyles(t => ({
  gap: { gap: t.spacing.md },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm },
  grow: { flex: 1 },
  filterBtn: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: -4, right: -4, minWidth: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  list: { gap: t.spacing.sm },
}));

/** accounts.vehicles - search, status tiles with counts, a filter sheet (type / site / customer) and vehicle cards. */
export function VehicleSearchScreen() {
  const s = useStyles();
  const { t } = useTranslation();
  const c = useTheme().colors;
  const vm = useVehicleSearchViewModel();
  const tiles = [{ key: undefined, label: t('filter.all'), count: vm.total }, ...vm.counts.map(x => ({ ...x, label: t(`vehicle.status.${x.key}`) }))];
  return (
    <ScreenContainer title={t('nav.vehicles')} subtitle={t('vehicle.count', { count: vm.items.length })} refreshing={vm.refreshing} onRefresh={vm.refetch}>
      <View style={s.gap}>
        <View style={s.searchRow}>
          <View style={s.grow}><SearchBar value={vm.search} onChangeText={vm.setSearch} placeholder={t('vehicle.searchHint')} debounceMs={300} /></View>
          <View>
            <Pressable accessibilityRole="button" accessibilityLabel={t('vehicle.filters')} onPress={vm.openSheet} style={[s.filterBtn, { backgroundColor: vm.activeFilters ? c.primary : c.surface, borderWidth: 1, borderColor: vm.activeFilters ? c.primary : c.border }]}>
              <Icon name="tune-variant" size={22} color={vm.activeFilters ? 'primaryContrast' : 'primary'} />
            </Pressable>
            {vm.activeFilters ? <View style={[s.badge, { backgroundColor: c.accent }]}><AppText variant="caption" bold color="primaryContrast">{vm.activeFilters}</AppText></View> : null}
          </View>
        </View>
        <StatusTiles items={tiles} value={vm.status} onChange={vm.setStatus} />
        {vm.loading ? <LoadingState /> : vm.error ? <ErrorState onRetry={vm.refetch} /> : vm.items.length === 0 ? <EmptyState icon="truck-outline" title={t('vehicle.none')} /> : (
          <View style={s.list}>{vm.items.map(v => <VehicleCard key={v.id} v={v} onPress={() => vm.open(v.id)} />)}</View>
        )}
      </View>
      <FilterSheet
        visible={vm.sheet} onClose={vm.closeSheet} count={vm.items.length} onClear={vm.clearFilters}
        groups={[
          { title: t('vehicle.filterType'), value: vm.type, onChange: vm.setType, allLabel: t('filter.all'), options: VEHICLE_TYPES.map(k => ({ key: k, label: t(`vehicle.type.${k}`) })) },
          { title: t('vehicle.filterSite'), value: vm.siteId, onChange: vm.setSiteId, allLabel: t('vehicle.allSites'), options: vm.sites.map(x => ({ key: x.id, label: x.name })) },
          { title: t('vehicle.filterCustomer'), value: vm.customerId, onChange: vm.setCustomerId, allLabel: t('vehicle.allCustomers'), options: vm.customers.map(x => ({ key: x.id, label: x.name })) },
        ]}
      />
    </ScreenContainer>
  );
}
