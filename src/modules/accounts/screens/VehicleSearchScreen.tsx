import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Badge, StatusPill } from '@/components/atoms';
import { Card, EmptyState, ErrorState, LoadingState } from '@/components/molecules';
import { SearchBar } from '@/components/inputs';
import { ScreenContainer } from '@/components/organisms';
import { makeStyles, useTheme } from '@/core/theme';
import { ChipStrip } from '../components/HistoryParts';
import { useVehicleSearchViewModel, VEHICLE_STATUSES, VEHICLE_TYPES } from '../viewmodels/useVehicleViewModels';

const useStyles = makeStyles(t => ({
  item: { marginBottom: t.spacing.sm, gap: 2 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5, marginRight: 6 },
  meta: { flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 8 },
}));

/** accounts.vehicles - find a vehicle by reg no / chassis / name; filter by type, status, site, customer. */
export function VehicleSearchScreen() {
  const s = useStyles();
  const { t } = useTranslation();
  const c = useTheme().colors;
  const vm = useVehicleSearchViewModel();
  return (
    <ScreenContainer title={t('nav.vehicles')} refreshing={vm.refreshing} onRefresh={vm.refetch}>
      <SearchBar value={vm.search} onChangeText={vm.setSearch} placeholder={t('vehicle.searchHint')} debounceMs={300} />
      <ChipStrip allLabel={t('filter.all')} value={vm.type} onChange={vm.setType} options={VEHICLE_TYPES.map(k => ({ key: k, label: t(`vehicle.type.${k}`) }))} />
      <ChipStrip allLabel={t('filter.all')} value={vm.status} onChange={vm.setStatus} options={VEHICLE_STATUSES.map(k => ({ key: k, label: t(`vehicle.status.${k}`) }))} />
      <ChipStrip allLabel={t('vehicle.allSites')} value={vm.siteId} onChange={vm.setSiteId} options={vm.sites.map(x => ({ key: x.id, label: x.name }))} />
      <ChipStrip allLabel={t('vehicle.allCustomers')} value={vm.customerId} onChange={vm.setCustomerId} options={vm.customers.map(x => ({ key: x.id, label: x.name }))} />
      {vm.loading ? <LoadingState /> : vm.error ? <ErrorState onRetry={vm.refetch} /> : vm.items.length === 0 ? <EmptyState icon="truck-outline" title={t('vehicle.none')} /> : vm.items.map(v => (
        <Card key={v.id} style={s.item} onPress={() => vm.open(v.id)}>
          <View style={s.head}>
            <AppText variant="h3">{v.name}</AppText>
            <StatusPill status={v.status} label={t(`vehicle.status.${v.status}`)} />
          </View>
          <AppText variant="caption" color="textSecondary">{v.regNo ?? t('vehicle.notRegistered', { chassis: v.chassisNo.slice(-4) })}</AppText>
          <AppText variant="caption" color="textSecondary" numberOfLines={1}>{[v.siteName, v.customerName].filter(Boolean).join(' · ') || t('vehicle.unassigned')}</AppText>
          <View style={s.meta}>
            {v.engineOn !== undefined ? <View style={[s.dot, { backgroundColor: v.engineOn ? c.success : c.textMuted }]} /> : null}
            {v.operatorName ? <AppText variant="caption">{v.operatorName}</AppText> : null}
            {v.fuelPercent !== undefined ? <Badge label={`${v.fuelPercent}%`} tone={v.fuelPercent < 20 ? 'danger' : 'neutral'} /> : null}
          </View>
        </Card>
      ))}
    </ScreenContainer>
  );
}
