import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Badge, Button } from '@/components/atoms';
import { DynamicForm } from '@/components/dynamic-form/DynamicForm';
import { BottomSheet, Card, EmptyState, ErrorState, KeyValueRow, ListItem, LoadingState, TabBarTop } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { usePermission } from '@/core/permissions';
import { P } from '@/core/permissions/permissions';
import { makeStyles } from '@/core/theme';
import { formatDateTime } from '@/core/utils/date';
import { AlertType } from '@/domain/models';
import { IconName } from '@/components/atoms/Icon';
import { alertGroup } from '@/domain/rules';
import { ChipStrip } from '@/modules/accounts/components/HistoryParts';
import { FleetMap } from '../components/FleetMap';
import { ALERT_GROUPS, ALERT_SEGMENTS, useAlertDetailViewModel, useAlertsViewModel } from '../viewmodels/useAlertsViewModels';
import { MyAlertsScreen } from './AlertScreens';

const useStyles = makeStyles(t => ({
  gap: { gap: t.spacing.md },
  map: { height: 200, borderRadius: t.radius.md, overflow: 'hidden' },
  two: { flexDirection: 'row', gap: t.spacing.sm },
  grow: { flex: 1 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: t.spacing.sm },
  top: { gap: t.spacing.sm },
}));

const GROUP_ICON: Record<string, IconName> = { GPS: 'map-marker-alert', FUEL: 'gas-station', IGNITION: 'engine-off', DEVICE: 'satellite-variant' };
export const alertIcon = (type: AlertType): IconName => GROUP_ICON[alertGroup(type)];
const TONE = { OPEN: 'danger', REASON_GIVEN: 'warning', CLOSED: 'success' } as const;

/** tracking.alerts (office): Open | Reason given | Closed, filter by group and site. */
export function OfficeAlertsScreen() {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useAlertsViewModel();
  return (
    <ScreenContainer title={t('nav.alerts')} refreshing={vm.refreshing} onRefresh={vm.refetch}>
      <View style={s.gap}>
        <View style={s.top}>
          <TabBarTop activeKey={vm.status} onChange={k => vm.setStatus(k as typeof vm.status)} tabs={ALERT_SEGMENTS.map(k => ({ key: k, label: `${t(`track.alert.seg.${k}`)}${k === 'OPEN' && vm.openCount ? ` (${vm.openCount})` : ''}` }))} />
          <ChipStrip allLabel={t('track.alert.allGroups')} value={vm.group} onChange={k => vm.setGroup(k as typeof vm.group)} options={ALERT_GROUPS.map(g => ({ key: g, label: t(`track.alert.group.${g}`) }))} />
          {vm.sites.length > 1 ? <ChipStrip allLabel={t('track.alert.allSites')} value={vm.siteId} onChange={vm.setSiteId} options={vm.sites.map(x => ({ key: x.id, label: x.name.split('–')[0].trim() }))} /> : null}
        </View>
        {vm.loading ? <LoadingState /> : vm.error ? <ErrorState onRetry={vm.refetch} /> : vm.alerts.length === 0 ? <EmptyState icon="bell-check-outline" title={t('alertReason.none')} /> : vm.alerts.map(a => (
          <Card key={a.id} onPress={() => vm.open(a.id)}>
            <ListItem leftIcon={alertIcon(a.type)} title={`${a.vehicleName} · ${t(`alertType.${a.type}`)}`} subtitle={a.details} right={<Badge label={t(`track.alert.seg.${a.status}`)} tone={TONE[a.status]} />} />
            <AppText variant="caption" color="textSecondary">{[a.siteName, formatDateTime(a.at)].filter(Boolean).join(' · ')}</AppText>
          </Card>
        ))}
      </View>
    </ScreenContainer>
  );
}

/** tracking.alerts - office users get the full list, operators their own vehicle's alerts. */
export function AlertsRootScreen() {
  const office = usePermission(P.ALERT_VIEW);
  return office ? <OfficeAlertsScreen /> : <MyAlertsScreen />;
}

/** tracking.alert.detail - event pin, values, operator, resolve / ask for reason. */
export function AlertDetailScreen({ route }: { route: { params: { id: string } } }) {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useAlertDetailViewModel(route.params.id);
  const a = vm.a;
  return (
    <ScreenContainer title={a ? t(`alertType.${a.type}`) : t('track.alert.title')} subtitle={a?.vehicleName} onBack={vm.goBack}>
      {vm.loading ? <LoadingState /> : vm.error || !a ? <ErrorState onRetry={vm.retry} /> : (
        <View style={s.gap}>
          {a.location.lat || a.location.lng ? <View style={s.map}><FleetMap eventPin={vm.pin} center={vm.pin} /></View> : null}
          <Card>
            <View style={s.row}><AppText variant="h3">{a.vehicleName}</AppText><Badge label={t(`track.alert.seg.${a.status}`)} tone={TONE[a.status]} /></View>
            <AppText>{a.details}</AppText>
            <KeyValueRow label={t('alertReason.time')} value={formatDateTime(a.at)} />
            {a.siteName ? <KeyValueRow label={t('track.site')} value={a.siteName} /> : null}
            {a.before !== undefined && a.after !== undefined ? <KeyValueRow label={t('track.alert.fuelChange')} value={`${a.before} L → ${a.after} L`} /> : null}
            {a.allocatedWindow ? <KeyValueRow label={t('track.alert.window')} value={`${formatDateTime(a.allocatedWindow.start)} – ${formatDateTime(a.allocatedWindow.end)}`} /> : null}
            {a.operatorName ? <KeyValueRow label={t('track.operator')} value={a.operatorName} /> : null}
          </Card>
          {a.reason ? <Card><AppText variant="h3">{t('alertReason.given')}</AppText><AppText>{a.reason}</AppText>{a.remark ? <AppText color="textSecondary">{a.remark}</AppText> : null}</Card> : null}
          {a.askedAt ? <AppText variant="caption" color="textSecondary">{t('track.alert.askedAt', { time: formatDateTime(a.askedAt) })}</AppText> : null}
          <View style={s.two}>
            <View style={s.grow}><Button title={t('track.callOperator')} variant="secondary" leftIcon="phone" disabled={!a.operatorPhone} onPress={vm.call} fullWidth /></View>
            <View style={s.grow}><Button title={t('track.openVehicle')} variant="secondary" leftIcon="truck" onPress={vm.openVehicle} fullWidth /></View>
          </View>
          {vm.canAsk ? <Button title={t('track.alert.ask')} variant="secondary" leftIcon="bell-ring" loading={vm.asking} onPress={vm.askOperator} fullWidth /> : null}
          {vm.canResolve ? <Button title={t('track.alert.resolve')} onPress={vm.openSheet} fullWidth /> : null}
          {vm.canGiveReason ? <Button title={t('alertReason.title')} onPress={vm.giveReason} fullWidth /> : null}
          <BottomSheet visible={vm.sheet} onClose={vm.closeSheet} title={t('track.alert.resolve')}>
            {vm.schema ? <DynamicForm schema={vm.schema} context={{ permissions: vm.permissions }} onSubmit={vm.resolve} submitting={vm.resolving} /> : <LoadingState />}
            {vm.formError ? <AppText color="danger">{vm.formError}</AppText> : null}
          </BottomSheet>
        </View>
      )}
    </ScreenContainer>
  );
}
