import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Badge, Button, Icon } from '@/components/atoms';
import { ProgressBar } from '@/components/atoms/ProgressBar';
import { Card, EmptyState, ErrorState, KeyValueRow, ListItem, LoadingState } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { makeStyles, useTheme } from '@/core/theme';
import { formatDateTime, formatTime } from '@/core/utils/date';
import { FleetMap } from '../components/FleetMap';
import { IgnitionBar } from '../components/IgnitionBar';
import { useVehicleLiveViewModel } from '../viewmodels/useVehicleLiveViewModel';

const useStyles = makeStyles(t => ({
  gap: { gap: t.spacing.md },
  map: { height: 220, borderRadius: t.radius.md, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm, padding: t.spacing.md, borderTopLeftRadius: t.radius.md, borderTopRightRadius: t.radius.md },
  body: { padding: t.spacing.md, gap: t.spacing.xs, backgroundColor: t.colors.surface, borderBottomLeftRadius: t.radius.md, borderBottomRightRadius: t.radius.md },
  two: { flexDirection: 'row', gap: t.spacing.sm },
  grow: { flex: 1 },
}));

function CardShell({ color, icon, title, children }: { color: string; icon: 'crosshairs-gps' | 'gas-station' | 'engine'; title: string; children: React.ReactNode }) {
  const s = useStyles();
  return (
    <View>
      <View style={[s.head, { backgroundColor: color }]}><Icon name={icon} size={20} color="white" /><AppText variant="h3" color="white">{title}</AppText></View>
      <View style={s.body}>{children}</View>
    </View>
  );
}

/** tracking.vehicle.live - "Crane A: details for the day" with GPS, fuel and ignition cards. */
export function VehicleLiveScreen({ route }: { route: { params: { id: string } } }) {
  const s = useStyles();
  const { t } = useTranslation();
  const c = useTheme().colors;
  const vm = useVehicleLiveViewModel(route.params.id);
  const v = vm.v;
  const statusLine = v ? [v.siteName, v.insideSite === undefined ? null : t(v.insideSite ? 'track.inside' : 'track.outside'), v.engineOn ? t('track.engineOn') : t('track.engineOff')].filter(Boolean).join(' – ') : '';
  return (
    <ScreenContainer title={v?.name ?? t('nav.fleet')} subtitle={v?.regNo} onBack={vm.goBack}>
      {vm.loading ? <LoadingState /> : vm.error || !v ? <ErrorState onRetry={vm.retry} /> : vm.noDevice ? <EmptyState icon="satellite-variant" title={t('track.noDevice')} /> : (
        <View style={s.gap}>
          <View style={s.map}><FleetMap vehicles={[v]} route={v.route} /></View>
          <AppText color={v.hasOpenAlert ? 'danger' : 'textSecondary'}>{statusLine}</AppText>

          <CardShell color={c.gps} icon="crosshairs-gps" title={t('track.gps')}>
            <KeyValueRow label={t('track.site')} value={v.siteName ?? '-'} />
            <KeyValueRow label={t('track.customer')} value={v.customerName ?? '-'} />
            <KeyValueRow label={t('track.reached')} value={v.arrivalAt ? formatTime(v.arrivalAt) : '-'} />
            <KeyValueRow label={t('track.state')} value={v.status === 'NO_SIGNAL' ? t('track.status.NO_SIGNAL') : v.speed > 0 ? t('track.status.MOVING') : t('track.status.STOPPED')} />
            <KeyValueRow label={t('track.lastReading')} value={v.lastReadingAt ? formatDateTime(v.lastReadingAt) : '-'} />
          </CardShell>

          <CardShell color={c.fuel} icon="gas-station" title={t('track.fuel')}>
            <AppText variant="h3">{t('track.tank', { level: Math.round(v.fuelLevel), cap: v.tankCapacityL })}</AppText>
            <ProgressBar value={v.fuelPercent / 100} tone={v.fuelPercent < 20 ? 'danger' : 'default'} />
            <KeyValueRow label={t('track.fuelStart')} value={`${v.fuelStartToday} L`} />
            <KeyValueRow label={t('track.fuelFilled')} value={`${v.fuelFilledToday} L`} />
            <KeyValueRow label={t('track.fuelUsed')} value={`${v.fuelUsedToday} L`} />
            <KeyValueRow label={t('track.perHour')} value={`${v.litresPerHour} L/h`} />
            {v.billCheck ? (v.billCheck.ok
              ? <Badge label={t('track.billOk', { n: v.billCheck.billLitres })} tone="success" />
              : <AppText color="danger" bold>{t('track.billDiff', { bill: v.billCheck.billLitres, sensor: v.billCheck.sensorLitres, diff: v.billCheck.difference })}</AppText>) : null}
          </CardShell>

          <CardShell color={c.ignition} icon="engine" title={t('track.ignition')}>
            <IgnitionBar spans={v.engineSpans} dayStartISO={vm.dayStart} labelFrom="9 am" labelTo="7 pm" />
            <KeyValueRow label={t('track.engineNow')} value={v.engineOn ? t('track.on') : t('track.off')} />
            <KeyValueRow label={t('track.engineHours')} value={`${v.engineHoursToday} h`} />
            <KeyValueRow label={t('track.allocated')} value={`${v.allocatedHours} h`} />
            <KeyValueRow label={t('track.extra')} value={`${v.extraHours} h`} />
            <KeyValueRow label={t('track.lastOff')} value={v.lastEngineOff ? formatTime(v.lastEngineOff) : '-'} />
          </CardShell>

          {v.alerts.length ? (
            <Card flush>
              <AppText variant="h3">{t('track.alerts.today')}</AppText>
              {v.alerts.map(a => <ListItem key={a.id} chevron leftIcon="bell-alert" title={t(`alertType.${a.type}`)} subtitle={`${formatTime(a.at)} · ${a.details}`} onPress={() => vm.openAlert(a.id)} />)}
            </Card>
          ) : null}

          <View style={s.two}>
            <View style={s.grow}><Button title={t('track.dayHistory')} leftIcon="calendar" onPress={vm.openDay} fullWidth /></View>
            <View style={s.grow}><Button title={t('track.callOperator')} variant="secondary" leftIcon="phone" disabled={!v.operatorPhone} onPress={vm.call} fullWidth /></View>
          </View>
          <Button title={t('track.vehicleHistory')} variant="ghost" onPress={vm.openHistory} fullWidth />
        </View>
      )}
    </ScreenContainer>
  );
}
