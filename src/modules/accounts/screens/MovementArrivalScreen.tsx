import React from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { Camera } from 'react-native-vision-camera';
import { useTranslation } from 'react-i18next';
import { AppText, Button, Icon, IconButton } from '@/components/atoms';
import { TextField } from '@/components/inputs';
import { makeStyles } from '@/core/theme';
import { useMovementArrivalViewModel } from '../viewmodels/useMovementArrivalViewModel';

const useStyles = makeStyles(t => ({
  root: { flex: 1, backgroundColor: '#000' },
  top: { position: 'absolute', top: t.spacing.xl, left: t.spacing.md, right: t.spacing.md, flexDirection: 'row', alignItems: 'center' },
  bottom: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: t.spacing.xl, alignItems: 'center' },
  shutter: { width: 76, height: 76, borderRadius: 38, borderWidth: 5, borderColor: '#fff', backgroundColor: 'rgba(255,255,255,0.35)' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: t.spacing.xl, gap: t.spacing.md },
  sheet: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: t.colors.surface, padding: t.spacing.lg, gap: t.spacing.sm, borderTopLeftRadius: t.radius.lg, borderTopRightRadius: t.radius.lg },
  warn: { backgroundColor: t.colors.warningBg, padding: t.spacing.sm, borderRadius: t.radius.md },
  actions: { flexDirection: 'row', gap: t.spacing.sm },
  flex: { flex: 1 },
}));

/** accounts.movement.arrival - live camera; outside the destination boundary needs a reason. */
export function MovementArrivalScreen({ route }: { route: { params: { id: string } } }) {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useMovementArrivalViewModel(route.params.id);
  const { cam } = vm;
  if (!cam.hasPermission) {
    return (
      <View style={s.root}>
        <View style={s.center}>
          <Icon name="camera-off" size={48} color="primaryContrast" />
          <AppText color="primaryContrast" align="center">{t('worklog.cameraNeeded')}</AppText>
          {cam.canAsk ? <Button title={t('scanner.allow')} onPress={cam.requestPermission} /> : <Button title={t('worklog.openSettings')} onPress={cam.openSettings} />}
          <Button title={t('action.close')} variant="ghost" onPress={vm.close} />
        </View>
      </View>
    );
  }
  return (
    <View style={s.root}>
      {vm.photo ? <Image source={{ uri: vm.photo.uri }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors />
        : cam.device ? <Camera style={StyleSheet.absoluteFill} device={cam.device} isActive outputs={[cam.photoOutput]} />
        : <View style={s.center}><AppText color="primaryContrast">{t('scanner.noCamera')}</AppText></View>}
      <View style={s.top}>
        <IconButton icon="close" accessibilityLabel={t('action.close')} onPress={vm.close} color="white" />
        <AppText color="primaryContrast" variant="h3">{vm.movement?.vehicleName} · {t('movement.confirmArrival')}</AppText>
      </View>
      {!vm.photo ? (
        <View style={s.bottom}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('worklog.capture')} onPress={vm.busy ? undefined : vm.capture} style={s.shutter} />
        </View>
      ) : (
        <View style={s.sheet}>
          {vm.outside ? (
            <View style={s.warn}>
              <AppText variant="caption" color="warning" bold>{t('movement.outsideWarning')}</AppText>
            </View>
          ) : null}
          {vm.outside ? <TextField label={t('movement.reasonLabel2')} value={vm.reason} onChangeText={vm.setReason} error={vm.error} multiline maxLength={200} required /> : null}
          <View style={s.actions}>
            <View style={s.flex}><Button title={t('worklog.retake')} variant="outline" onPress={vm.retake} fullWidth /></View>
            <View style={s.flex}><Button title={t('movement.confirmArrival')} onPress={vm.submit} loading={vm.busy} fullWidth /></View>
          </View>
        </View>
      )}
    </View>
  );
}
