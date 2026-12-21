import React from 'react';
import { FlatList, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Badge, Button, Icon } from '@/components/atoms';
import { ProgressBar } from '@/components/atoms/ProgressBar';
import { Card, EmptyState, ErrorState, LoadingState, TabBarTop } from '@/components/molecules';
import { SearchBar } from '@/components/inputs';
import { ScreenContainer } from '@/components/organisms';
import { makeStyles } from '@/core/theme';
import { formatTime } from '@/core/utils/date';
import { FleetItem } from '@/domain/models/views';
import { ChipStrip } from '@/modules/accounts/components/HistoryParts';
import { FleetMap, useStatusColor } from '../components/FleetMap';
import { STATUS_CHIPS, useFleetViewModel } from '../viewmodels/useFleetViewModel';

const useStyles = makeStyles(t => ({
  top: { padding: t.spacing.md, gap: t.spacing.sm },
  fill: { flex: 1 },
  card: { position: 'absolute', left: t.spacing.md, right: t.spacing.md, bottom: t.spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: t.spacing.sm },
  two: { flexDirection: 'row', gap: t.spacing.sm },
  grow: { flex: 1 },
  list: { padding: t.spacing.md, gap: t.spacing.sm },
  dot: { width: 10, height: 10, borderRadius: 5 },
}));

/** One vehicle row (list mode and the map's mini card share it). */
function VehicleRow({ v, ago, onPress }: { v: FleetItem; ago: { minutes: number | null; stale: boolean }; onPress: () => void }) {
  const s = useStyles();
  const { t } = useTranslation();
  const color = useStatusColor()(v.mapStatus);
  return (
    <Card onPress={onPress}>
      <View style={s.row}>
        <View style={s.row}><View style={[s.dot, { backgroundColor: color }]} /><AppText variant="h3">{v.name}</AppText></View>
        <Badge label={t(`track.status.${v.mapStatus}`)} tone={v.mapStatus === 'ALERT' ? 'danger' : v.mapStatus === 'MOVING' ? 'info' : v.mapStatus === 'STOPPED' ? 'success' : 'neutral'} />
      </View>
      <AppText variant="caption" color="textSecondary">{v.siteName ?? t('track.noSite')}</AppText>
      <View style={s.row}>
        <AppText variant="caption" color={ago.stale ? 'warning' : 'textSecondary'}>
          {v.lastReadingAt ? `${formatTime(v.lastReadingAt)} · ${t('track.minAgo', { n: ago.minutes ?? 0 })}` : t('track.noReading')}
        </AppText>
        <View style={s.row}><Icon name="engine" size={14} color={v.engineOn ? 'success' : 'textMuted'} /><AppText variant="caption">{v.fuelPercent}%</AppText></View>
      </View>
      <ProgressBar value={v.fuelPercent / 100} tone={v.fuelPercent < 20 ? 'danger' : 'default'} />
    </Card>
  );
}

/** tracking.fleet - full-height map or list, search + chips with counts, mini card on tap. */
export function FleetScreen() {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useFleetViewModel();
  const chips = [
    ...STATUS_CHIPS.map(k => ({ key: k as string, label: `${t(`track.status.${k}`)} (${vm.counts[k] ?? 0})` })),
    ...vm.sites.map(x => ({ key: `site:${x.id}`, label: `${x.name.split('–')[0].trim()} (${vm.counts[`site:${x.id}`] ?? 0})` })),
  ];
  return (
    <ScreenContainer title={t('nav.fleet')} scroll={false}>
      <View style={s.top}>
        <SearchBar value={vm.search} onChangeText={vm.setSearch} placeholder={t('track.search')} />
        <ChipStrip allLabel={`${t('track.status.ALL')} (${vm.counts.ALL ?? 0})`} value={vm.filter === 'ALL' ? undefined : vm.filter} onChange={k => vm.setFilter((k ?? 'ALL') as typeof vm.filter)} options={chips} />
        <TabBarTop activeKey={vm.mode} onChange={k => vm.setMode(k as 'MAP' | 'LIST')} tabs={[{ key: 'MAP', label: t('track.map') }, { key: 'LIST', label: t('track.list') }]} />
      </View>
      {vm.loading ? <LoadingState /> : vm.error ? <ErrorState onRetry={vm.refetch} /> : vm.mode === 'MAP' ? (
        <View style={s.fill}>
          <FleetMap layers={vm.layers} vehicles={vm.vehicles} onSelect={vm.select} />
          {vm.selected ? (
            <View style={s.card}>
              <Card>
                <VehicleRow v={vm.selected} ago={vm.ago(vm.selected)} onPress={() => vm.openLive(vm.selected?.vehicleId as string)} />
                <AppText variant="caption" color="textSecondary">{[vm.selected.customerName, vm.selected.operatorName].filter(Boolean).join(' · ')}</AppText>
                <View style={s.two}>
                  <View style={s.grow}><Button title={t('track.details')} size="md" onPress={() => vm.openLive(vm.selected?.vehicleId as string)} fullWidth /></View>
                  <View style={s.grow}><Button title={t('track.callOperator')} size="md" variant="secondary" leftIcon="phone" disabled={!vm.selected.operatorPhone} onPress={() => vm.call(vm.selected?.operatorPhone)} fullWidth /></View>
                </View>
              </Card>
            </View>
          ) : null}
        </View>
      ) : (
        <FlatList
          data={vm.vehicles} keyExtractor={v => v.vehicleId} contentContainerStyle={s.list} refreshing={vm.refreshing} onRefresh={vm.refetch}
          ListEmptyComponent={<EmptyState icon="truck-outline" title={t('track.none')} />}
          renderItem={({ item }) => <VehicleRow v={item} ago={vm.ago(item)} onPress={() => vm.openLive(item.vehicleId)} />}
        />
      )}
    </ScreenContainer>
  );
}
