import React, { useState } from 'react';
import { Image, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { makeStyles } from '@/core/theme';
import { PhotoValue } from '@/domain/models/common';
import { capturePhoto, CameraPermissionError, CameraUnavailableError, pickPhoto } from '@/core/services/camera';
import { toast } from '@/core/ui/toastStore';
import { formatDateTime } from '@/core/utils/date';
import { AppText } from '../atoms/AppText';
import { Button } from '../atoms/Button';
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
  row: { flexDirection: 'row', alignItems: 'center' },
  thumb: { width: 96, height: 96, borderRadius: t.radius.md, backgroundColor: t.colors.surfaceAlt },
  meta: { flex: 1, marginLeft: t.spacing.md },
  actions: { flexDirection: 'row', marginTop: t.spacing.sm },
  gap: { width: t.spacing.sm },
  grow: { flex: 1 },
}));

/** Camera-first photo input. Stores { uri, capturedAt, lat, lng }. */
export function PhotoField({ label, helper, error, required, value, onChange, allowGallery = true, disabled }: PhotoFieldProps) {
  const s = useStyles();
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

  return (
    <FieldShell label={label} helper={helper} error={error} required={required}>
      {value ? (
        <View style={s.row}>
          <Button title={t('action.viewPhoto')} variant="ghost" size="md" onPress={() => setViewer(true)} />
          <Image source={{ uri: value.uri }} style={s.thumb} accessibilityIgnoresInvertColors />
          <View style={s.meta}>
            <AppText variant="caption" color="textSecondary">{formatDateTime(value.capturedAt)}</AppText>
            {value.lat != null && value.lng != null ? (
              <AppText variant="caption" color="textMuted" tabular>{value.lat.toFixed(5)}, {value.lng.toFixed(5)}</AppText>
            ) : null}
          </View>
        </View>
      ) : null}
      <View style={s.actions}>
        <View style={s.grow}>
          <Button
            title={value ? t('action.retake') : t('action.takePhoto')}
            leftIcon="camera"
            variant={value ? 'outline' : 'primary'}
            loading={busy}
            disabled={disabled}
            onPress={() => run(capturePhoto)}
            fullWidth
          />
        </View>
        {allowGallery && !value ? (
          <>
            <View style={s.gap} />
            <Button title={t('action.gallery')} leftIcon="image" variant="secondary" disabled={disabled || busy} onPress={() => run(pickPhoto)} />
          </>
        ) : null}
        {value ? (
          <>
            <View style={s.gap} />
            <Button title={t('action.remove')} variant="ghost" onPress={() => onChange(undefined)} />
          </>
        ) : null}
      </View>
      <PhotoViewer uri={value?.uri} visible={viewer} onClose={() => setViewer(false)} />
    </FieldShell>
  );
}
