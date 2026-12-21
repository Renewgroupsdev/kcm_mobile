import React from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { Camera } from 'react-native-vision-camera';
import { useTranslation } from 'react-i18next';
import { AppText, Button, Icon, IconButton } from '@/components/atoms';
import { TextField } from '@/components/inputs';
import { makeStyles } from '@/core/theme';
import { formatDateTime } from '@/core/utils/date';
import { CaptureParams, useWorkCaptureViewModel } from '../viewmodels/useWorkCaptureViewModel';

const useStyles = makeStyles(t => ({
  root: { flex: 1, backgroundColor: '#000' },
  top: { position: 'absolute', top: t.spacing.xl, left: t.spacing.md, right: t.spacing.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  topText: { flex: 1, marginHorizontal: t.spacing.sm },
  frame: { position: 'absolute', alignSelf: 'center', top: '22%', width: '86%', height: '40%', borderWidth: 2, borderColor: t.colors.accent, borderRadius: t.radius.md },
  hint: { position: 'absolute', alignSelf: 'center', top: '64%' },
  bottom: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: t.spacing.xl, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' },
  shutter: { width: 76, height: 76, borderRadius: 38, borderWidth: 5, borderColor: '#fff', backgroundColor: 'rgba(255,255,255,0.35)' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: t.spacing.xl, gap: t.spacing.md },
  sheet: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: t.colors.surface, padding: t.spacing.lg, gap: t.spacing.sm, borderTopLeftRadius: t.radius.lg, borderTopRightRadius: t.radius.lg },
  warn: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm, backgroundColor: t.colors.warningBg, padding: t.spacing.sm, borderRadius: t.radius.md },
  actions: { flexDirection: 'row', gap: t.spacing.sm },
  flex: { flex: 1 },
  spacer: { width: 44 },
}));

/** accounts.worklog.capture - full-screen LIVE camera. No gallery unless config.worklog.allowGallery. */
export function WorkCaptureScreen({ route }: { route: { params: CaptureParams } }) {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useWorkCaptureViewModel(route.params);
  const { cam } = vm;
  const title = `${vm.assignment?.vehicle?.name ?? ''} · ${t(vm.mode === 'START' ? 'worklog.start' : 'worklog.end')}`;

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
      {vm.photo ? (
        <Image source={{ uri: vm.photo.uri }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors />
      ) : cam.device ? (
        <>
          <Camera style={StyleSheet.absoluteFill} device={cam.device} isActive outputs={[cam.photoOutput]} />
          <View style={s.frame} pointerEvents="none" />
          <AppText style={s.hint} color="primaryContrast" variant="bodySmall">{t('worklog.frameHint')}</AppText>
        </>
      ) : (
        <View style={s.center}><AppText color="primaryContrast">{t('scanner.noCamera')}</AppText></View>
      )}

      <View style={s.top}>
        <IconButton icon="close" color="primaryContrast" accessibilityLabel={t('action.close')} onPress={vm.close} />
        <AppText style={s.topText} color="primaryContrast" variant="h3" numberOfLines={1}>{title}</AppText>
        {!vm.photo ? <IconButton icon={cam.flash === 'on' ? 'flash' : 'flash-off'} color="primaryContrast" accessibilityLabel={t('worklog.flash')} onPress={cam.toggleFlash} /> : null}
      </View>

      {vm.photo ? (
        <View style={s.sheet}>
          <AppText variant="bodySmall" color="textSecondary">{t('worklog.capturedAt', { time: formatDateTime(vm.photo.capturedAt) })}</AppText>
          <AppText variant="bodySmall" color={vm.locationOk ? 'success' : 'warning'}>{vm.locationOk ? t('worklog.locationSaved') : t('worklog.locationMissing')}</AppText>
          {vm.outsideSite ? (
            <View style={s.warn}><Icon name="map-marker-alert" color="warning" /><AppText variant="bodySmall" color="warning">{t('worklog.outsideSite')}</AppText></View>
          ) : null}
          {vm.mode === 'END' ? <TextField label={t('worklog.remarkPrompt')} value={vm.remark} onChangeText={vm.setRemark} multiline maxLength={300} /> : null}
          <View style={s.actions}>
            <View style={s.flex}><Button title={t('action.retake')} variant="outline" fullWidth onPress={vm.retake} /></View>
            <View style={s.flex}><Button title={t('worklog.usePhoto')} fullWidth loading={vm.busy} onPress={vm.submit} /></View>
          </View>
        </View>
      ) : (
        <View style={s.bottom}>
          {vm.allowGallery ? <IconButton icon="image" color="primaryContrast" accessibilityLabel={t('action.gallery')} onPress={vm.gallery} /> : <View style={s.spacer} />}
          <Pressable accessibilityRole="button" accessibilityLabel={t('action.takePhoto')} onPress={vm.busy ? undefined : vm.capture} style={s.shutter} />
          <IconButton icon="camera-flip" color="primaryContrast" accessibilityLabel={t('worklog.flip')} onPress={cam.flip} />
        </View>
      )}
    </View>
  );
}
