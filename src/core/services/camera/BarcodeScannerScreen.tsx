import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { Camera, ScannedObject, useCameraDevice, useCameraPermission, useObjectOutput } from 'react-native-vision-camera';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/atoms/AppText';
import { Button } from '@/components/atoms/Button';
import { IconButton } from '@/components/atoms/IconButton';
import { TextField } from '@/components/inputs/TextField';
import { makeStyles } from '@/core/theme';
import { hapticSuccess } from './haptics';
import { closeScanner, openScanner, useScannerStore } from './scannerStore';
import { registerBarcodeScanner } from './index';

const TYPES = ['qr', 'ean-13', 'ean-8', 'code-128', 'code-39', 'upc-e', 'data-matrix'] as const;
const OBJECT_TYPES = [...TYPES];

const useStyles = makeStyles(t => ({
  root: { flex: 1, backgroundColor: '#000' },
  top: { position: 'absolute', top: t.spacing.xl, left: t.spacing.md, right: t.spacing.md, flexDirection: 'row', justifyContent: 'space-between' },
  frame: { position: 'absolute', alignSelf: 'center', top: '30%', width: 260, height: 160, borderWidth: 2, borderColor: t.colors.primary, borderRadius: t.radius.md },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: t.spacing.lg, backgroundColor: t.colors.surface, gap: t.spacing.sm },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: t.spacing.xl, gap: t.spacing.md },
}));

function ScannerBody() {
  const s = useStyles();
  const { t } = useTranslation();
  const { hasPermission, requestPermission } = useCameraPermission();
  const device = useCameraDevice('back');
  const [torch, setTorch] = useState(false);
  const [manual, setManual] = useState('');
  const done = useRef(false);

  useEffect(() => {
    if (!hasPermission) {
      requestPermission();
    }
  }, [hasPermission, requestPermission]);

  const onScanned = useCallback((objects: ScannedObject[]) => {
    const code = objects.map(o => (o as { value?: string }).value).find(Boolean);
    if (code && !done.current) {
      done.current = true;
      hapticSuccess();
      closeScanner(code);
    }
  }, []);
  const output = useObjectOutput({ types: OBJECT_TYPES, onObjectsScanned: onScanned });

  return (
    <View style={s.root}>
      {hasPermission && device ? (
        <>
          <Camera style={StyleSheet.absoluteFill} device={device} isActive outputs={[output]} torchMode={torch ? 'on' : 'off'} />
          <View style={s.frame} pointerEvents="none" />
        </>
      ) : (
        <View style={s.center}>
          <AppText color="primaryContrast" align="center">{hasPermission ? t('scanner.noCamera') : t('scanner.needPermission')}</AppText>
          {!hasPermission && <Button title={t('scanner.allow')} onPress={requestPermission} />}
        </View>
      )}
      <View style={s.top}>
        <IconButton icon="close" color="primaryContrast" accessibilityLabel={t('action.close')} onPress={() => closeScanner(null)} />
        <IconButton icon={torch ? 'flashlight' : 'flashlight-off'} color="primaryContrast" accessibilityLabel={t('scanner.torch')} onPress={() => setTorch(v => !v)} />
      </View>
      <View style={s.bottom}>
        <AppText variant="bodySmall" color="textSecondary">{t('scanner.hint')}</AppText>
        <TextField label={t('scanner.manual')} value={manual} onChangeText={setManual} autoCapitalize="characters" />
        <Button title={t('action.confirm')} disabled={!manual.trim()} onPress={() => closeScanner(manual.trim())} />
      </View>
    </View>
  );
}

/** Mount once near the app root. Registers itself as the app-wide barcode scanner. */
export function BarcodeScannerHost() {
  const visible = useScannerStore(st => st.visible);
  useEffect(() => {
    registerBarcodeScanner(openScanner);
    return () => registerBarcodeScanner(null);
  }, []);
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={() => closeScanner(null)} statusBarTranslucent>
      {visible ? <ScannerBody /> : null}
    </Modal>
  );
}
