import React, { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { makeStyles, useTheme } from '@/core/theme';
import { PhotoValue } from '@/domain/models/common';
import { capturePhoto, CameraPermissionError, CameraUnavailableError, pickPhoto } from '@/core/services/camera';
import { toast } from '@/core/ui/toastStore';
import { formatDateTime } from '@/core/utils/date';
import { AppText } from '../atoms/AppText';
import { Button } from '../atoms/Button';
import { Icon, IconName } from '../atoms/Icon';
import { PhotoViewer } from '../molecules/PhotoViewer';
import { FieldShell } from './FieldShell';

export interface PhotoFieldProps {
  label?: string;
  helper?: string;
  error?: string;
  required?: boolean;
  value?: PhotoValue;
  onChange: (v: PhotoValue | undefined) => void;
  /** Show "choose from gallery" next to the camera button. Default true. */
  allowGallery?: boolean;
  disabled?: boolean;
}

const useStyles = makeStyles(t => ({
  tiles: { flexDirection: 'row', gap: t.spacing.md },
  tile: { flex: 1, minHeight: 92, borderRadius: 18, alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1.5, borderStyle: 'dashed' },
  preview: { borderRadius: 18, overflow: 'hidden', backgroundColor: t.colors.surfaceAlt },
  image: { width: '100%', height: 190 },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: t.spacing.sm },
  actions: { flexDirection: 'row', gap: t.spacing.xs },
}));

/** Camera-first photo input. Stores { uri, capturedAt, lat, lng }. */
export function PhotoField({ label, helper, error, required, value, onChange, allowGallery = true, disabled }: PhotoFieldProps) {
  const s = useStyles();
  const c = useTheme().colors;
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [viewer, setViewer] = useState(false);

  const run = async (fn: () => Promise<PhotoValue | null>) => {
    setBusy(true);
    try {
      const p = await fn();
      if (p) {
        onChange(p);
      }
    } catch (e) {
      toast.error(t(e instanceof CameraPermissionError ? 'worklog.cameraNeeded' : e instanceof CameraUnavailableError ? 'scanner.noCamera' : 'error.unknown'));
    } finally {
      setBusy(false);
    }
  };

  const tile = (icon: IconName, title: string, onPress: () => void, tint: string, bg: string, key: string) => (
    <Pressable key={key} accessibilityRole="button" accessibilityLabel={title} disabled={disabled || busy} onPress={onPress} style={[s.tile, { backgroundColor: bg, borderColor: tint, opacity: disabled ? 0.5 : 1 }]}>
      <Icon name={icon} size={28} color={tint} />
      <AppText variant="bodySmall" bold style={{ color: tint }}>{title}</AppText>
    </Pressable>
  );
  return (
    <FieldShell label={label} helper={helper} error={error} required={required}>
      {value ? (
        <View style={s.preview}>
          <Pressable accessibilityRole="imagebutton" accessibilityLabel={t('action.viewPhoto')} onPress={() => setViewer(true)}>
            <Image source={{ uri: value.uri }} style={s.image} resizeMode="cover" accessibilityIgnoresInvertColors />
          </Pressable>
          <View style={s.bar}>
            <AppText variant="caption" color="textSecondary">{formatDateTime(value.capturedAt)}</AppText>
            <View style={s.actions}>
              <Button title={t('action.retake')} leftIcon="camera" variant="ghost" size="md" loading={busy} disabled={disabled} onPress={() => run(capturePhoto)} />
              <Button title={t('action.remove')} variant="ghost" size="md" onPress={() => onChange(undefined)} />
            </View>
          </View>
        </View>
      ) : (
        <View style={s.tiles}>
          {tile('camera', t('action.takePhoto'), () => run(capturePhoto), c.primary, c.infoBg, 'cam')}
          {allowGallery ? tile('image-multiple', t('action.gallery'), () => run(pickPhoto), c.textSecondary, c.surfaceAlt, 'gal') : null}
        </View>
      )}
      <PhotoViewer uri={value?.uri} visible={viewer} onClose={() => setViewer(false)} />
    </FieldShell>
  );
}
