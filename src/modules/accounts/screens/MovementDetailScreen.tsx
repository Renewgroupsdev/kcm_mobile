import React from 'react';
import { Image, Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AmountText, AppText, Badge, Button, StatusPill } from '@/components/atoms';
import { DecisionSheet } from '@/components/approval';
import { Card, ErrorState, KeyValueRow, LoadingState, PhotoViewer } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { makeStyles } from '@/core/theme';
import { formatDate, formatDateTime } from '@/core/utils/date';
import { useMovementDetailViewModel } from '../viewmodels/useMovementDetailViewModel';

const useStyles = makeStyles(t => ({
  gap: { height: t.spacing.md },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  img: { height: 140, borderRadius: t.radius.md, backgroundColor: t.colors.surfaceAlt, marginTop: t.spacing.sm },
  warn: { backgroundColor: t.colors.warningBg, padding: t.spacing.sm, borderRadius: t.radius.sm, marginTop: t.spacing.sm },
  actions: { flexDirection: 'row', gap: t.spacing.md },
  half: { flex: 1 },
}));

/** accounts.movement.detail - all movement fields; MD approves SPECIAL; site in-charge confirms arrival. */
export function MovementDetailScreen({ route }: { route: { params: { id: string } } }) {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useMovementDetailViewModel(route.params.id);
  const m = vm.m;
  const left = vm.hoursLeft;
  const footer = !m ? undefined : m.canApprove ? (
    <View style={s.actions}>
      <View style={s.half}><Button title={t('approval.reject')} variant="danger" onPress={vm.openSheet} fullWidth /></View>
      <View style={s.half}><Button title={t('approval.approve')} onPress={vm.openSheet} fullWidth /></View>
    </View>
  ) : m.canConfirmArrival ? <Button title={t('movement.confirmArrival')} leftIcon="camera" onPress={vm.confirmArrival} fullWidth /> : undefined;
  return (
    <ScreenContainer title={m?.vehicleName ?? t('nav.movements')} subtitle={m?.challanNo} onBack={vm.goBack} footer={footer}>
      {vm.loading ? <LoadingState /> : vm.error || !m ? <ErrorState onRetry={vm.refetch} /> : (
        <>
          <View style={s.head}>
            <Badge label={t(`movement.process.${m.process}`)} tone={m.process === 'SPECIAL' ? 'primary' : 'info'} />
            <StatusPill status={m.status} label={t(`movement.status.${m.status}`)} />
          </View>
          <View style={s.gap} />
          <Card>
            <KeyValueRow label={t('movement.regNo')} value={m.regNo} />
            <KeyValueRow label={t('movement.chassisNo')} value={m.chassisNo} />
            <KeyValueRow label={t('movement.machineType')} value={m.vehicleType} />
            <KeyValueRow label={t('movement.hsn')} value={m.hsn} />
            <View style={s.head}><AppText color="textSecondary">{t('movement.value')}</AppText><AmountText paise={m.value} sensitive bold /></View>
            <KeyValueRow label={t('movement.reasonLabel')} value={t(`movement.reason.${m.reason}`)} />
            {m.siteName ? <KeyValueRow label={t('movement.site')} value={`${m.siteName}${m.customerName ? ` · ${m.customerName}` : ''}`} /> : null}
          </Card>
          <View style={s.gap} />
          <Card>
            <KeyValueRow label={t('movement.from')} value={m.fromPlace} />
            <KeyValueRow label={t('movement.to')} value={m.toPlace} />
            <KeyValueRow label={t('movement.distance')} value={`${m.distanceKm} km`} />
            <KeyValueRow label={t('movement.date')} value={formatDate(m.date)} />
            <KeyValueRow label={t('movement.transporter')} value={m.transporterName} />
            <KeyValueRow label={t('movement.transportVehicle')} value={m.transportVehicleNo} />
            <KeyValueRow label={t('movement.challan')} value={m.challanNo} />
            {m.ewayBillNo ? <KeyValueRow label={t('movement.eway')} value={m.ewayBillNo} /> : null}
            {m.ewayValidUntil ? <KeyValueRow label={t('movement.validTill')} value={formatDateTime(m.ewayValidUntil)} /> : null}
            {left !== null && m.status !== 'ARRIVED' ? (
              <AppText variant="caption" color={left < 6 ? 'danger' : 'textSecondary'}>
                {left <= 0 ? t('movement.expired') : t('movement.expiresIn', { h: Math.floor(left), m: Math.round((left % 1) * 60) })}
              </AppText>
            ) : null}
          </Card>
          {m.mdApproval?.remark ? <><View style={s.gap} /><Card><AppText variant="caption" color="textSecondary">{t('movement.mdRemark')}</AppText><AppText>{m.mdApproval.remark}</AppText></Card></> : null}
          {m.gpsReachedAt ? <><View style={s.gap} /><AppText color="info">{t('movement.gpsReached', { at: formatDateTime(m.gpsReachedAt) })}</AppText></> : null}
          {m.arrival ? (
            <>
              <View style={s.gap} />
              <Card>
                <AppText variant="h3">{t('movement.arrived')}</AppText>
                <AppText variant="caption" color="textSecondary">{formatDateTime(m.arrival.at)}</AppText>
                <Pressable accessibilityRole="imagebutton" accessibilityLabel={t('movement.arrivalPhoto')} onPress={() => vm.openViewer(m.arrival?.photo.uri)}>
                  <Image source={{ uri: m.arrival.photo.uri }} style={s.img} accessibilityIgnoresInvertColors />
                </Pressable>
                {m.arrival.outsideSite ? <View style={s.warn}><AppText variant="caption" color="warning">{t('movement.outsideNote', { reason: m.arrival.reason })}</AppText></View> : null}
              </Card>
            </>
          ) : null}
          <PhotoViewer uri={vm.viewer} visible={!!vm.viewer} onClose={vm.closeViewer} />
          <DecisionSheet
            visible={vm.sheet} onClose={vm.closeSheet} title={m.vehicleName} onSubmit={vm.submit} submitting={vm.submitting} remarkRequiredOn={['REJECT']}
            summary={<AmountText paise={m.value} variant="h2" sensitive bold />}
            labels={{ approve: t('approval.approve'), reject: t('approval.reject'), remark: t('approval.remark'), remarkRequired: t('approval.remarkRequired'), confirmTitle: t('approval.confirmApprove'), confirm: t('approval.approve'), cancel: t('action.cancel') }} />
        </>
      )}
    </ScreenContainer>
  );
}
