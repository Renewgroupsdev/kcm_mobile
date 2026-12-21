import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Badge, Button } from '@/components/atoms';
import { Card, EmptyState, KeyValueRow, ListItem, LoadingState } from '@/components/molecules';
import { DateField } from '@/components/inputs';
import { ScreenContainer } from '@/components/organisms';
import { makeStyles } from '@/core/theme';
import { formatTime, startOfDayIST } from '@/core/utils/date';
import { FleetMap } from '../components/FleetMap';
import { FuelChart } from '../components/FuelChart';
import { IgnitionBar } from '../components/IgnitionBar';
import { Kpi, KpiRow } from '@/modules/accounts/components/HistoryParts';
import { useVehicleDayViewModel } from '../viewmodels/useVehicleLiveViewModel';

const useStyles = makeStyles(t => ({
  gap: { gap: t.spacing.md },
  map: { height: 240, borderRadius: t.radius.md, overflow: 'hidden' },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs },
}));

/** tracking.vehicle.day - one day: route + stops, engine on/off, fuel graph, work photos, summary, PDF. Cranes / Poclains lead with engine hours. */
export function VehicleDayScreen({ route }: { route: { params: { id: string } } }) {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useVehicleDayViewModel(route.params.id);
  const d = vm.d;
  const sum = d?.summary;
  const distance = <Kpi key="d" label={t('track.day.distance')}><AppText variant="h3">{sum?.distanceKm ?? 0} km</AppText></Kpi>;
  const hours = <Kpi key="h" label={t('track.day.engineHours')}><AppText variant="h3">{sum?.engineHours ?? 0} h</AppText></Kpi>;
  return (
    <ScreenContainer title={vm.vehicle?.name ?? t('track.day.title')} subtitle={t('track.day.title')} onBack={vm.goBack} headerRight={d ? <Button title={t('track.day.share')} size="md" variant="ghost" leftIcon="share-variant" onPress={vm.share} /> : undefined}>
      <View style={s.gap}>
        <DateField label={t('track.day.date')} value={vm.date} onChange={v => v && vm.setDate(v)} />
        {vm.loading ? <LoadingState /> : vm.noData || !d || !sum ? <EmptyState icon="calendar-remove" title={t('track.day.noData')} /> : (
          <>
            <View style={s.map}><FleetMap route={sum.route} stops={vm.stopPins} center={sum.route[0]} /></View>
            <KpiRow>{vm.d?.highlightHours ? [hours, distance] : [distance, hours]}</KpiRow>
            <KpiRow>
              <Kpi label={t('track.day.fuelUsed')}><AppText variant="h3">{sum.fuelUsed} L</AppText></Kpi>
              <Kpi label={t('track.day.perHour')}><AppText variant="h3">{sum.litresPerHour}</AppText></Kpi>
              <Kpi label={t('track.day.extra')}><AppText variant="h3" color={d.extraHours > 0 ? 'warning' : 'textPrimary'}>{d.extraHours} h</AppText></Kpi>
            </KpiRow>
            <Card>
              <KeyValueRow label={t('track.reached')} value={sum.arrivalAt ? formatTime(sum.arrivalAt) : '-'} />
              <KeyValueRow label={t('track.day.left')} value={sum.leftAt ? formatTime(sum.leftAt) : '-'} />
              {d.siteName ? <KeyValueRow label={t('track.site')} value={d.siteName} /> : null}
            </Card>
            <Card>
              <AppText variant="h3">{t('track.ignition')}</AppText>
              <IgnitionBar spans={sum.engineSpans} dayStartISO={startOfDayIST(sum.date)} labelFrom="9 am" labelTo="7 pm" />
              {sum.engineSpans.map(sp => <AppText key={sp.on} variant="caption">{t('track.on')} {formatTime(sp.on)} – {t('track.off')} {formatTime(sp.off)}</AppText>)}
            </Card>
            <Card>
              <AppText variant="h3">{t('track.fuel')}</AppText>
              {vm.series.length > 1 ? <FuelChart points={vm.series} fills={d.fills} tankL={vm.vehicle?.tankCapacityL ?? 200} startLabel={`${sum.fuelStart} L`} endLabel={`${sum.fuelEnd} L`} /> : <AppText color="textSecondary">{`${sum.fuelStart} L → ${sum.fuelEnd} L`}</AppText>}
              {d.fills.map(f => <Badge key={f.ts} label={t('track.day.filled', { n: f.litres, time: formatTime(f.ts) })} tone="success" />)}
            </Card>
            {d.stops.length ? <Card flush><AppText variant="h3">{t('track.day.stops')}</AppText>{d.stops.map(st => <ListItem key={st.at} leftIcon="map-marker" title={`${formatTime(st.at)} – ${formatTime(st.until)}`} subtitle={t('track.day.stopMin', { n: st.minutes })} />)}</Card> : null}
            {d.workPhotos.length ? <Card><AppText variant="h3">{t('track.day.photos')}</AppText><AppText variant="caption" color="textSecondary">{t('track.day.photoCount', { n: d.workPhotos.length })}</AppText></Card> : null}
          </>
        )}
      </View>
    </ScreenContainer>
  );
}
