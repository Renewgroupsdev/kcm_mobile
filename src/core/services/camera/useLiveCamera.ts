import { useCallback, useState } from 'react';
import { Linking } from 'react-native';
import { useCameraDevice, useCameraPermission, usePhotoOutput } from 'react-native-vision-camera';

/**
 * Live camera for proof photos (no gallery). Wraps vision-camera so ViewModels/screens stay simple.
 * Photos are captured at most 1280 px wide.
 */
export function useLiveCamera() {
  const { hasPermission, canRequestPermission, requestPermission } = useCameraPermission();
  const [position, setPosition] = useState<'back' | 'front'>('back');
  const [flash, setFlash] = useState<'off' | 'on'>('off');
  const device = useCameraDevice(position);
  const photoOutput = usePhotoOutput({ targetResolution: { width: 1280, height: 960 }, quality: 0.8 });

  /** @returns file path of the captured JPEG. */
  const takePhoto = useCallback(async (): Promise<string> => {
    const file = await photoOutput.capturePhotoToFile({ flashMode: flash }, {});
    return file.filePath;
  }, [photoOutput, flash]);

  return {
    hasPermission,
    /** false = user denied permanently: only the system settings can fix it. */
    canAsk: canRequestPermission,
    requestPermission,
    openSettings: () => Linking.openSettings(),
    device,
    photoOutput,
    flash,
    toggleFlash: () => setFlash(f => (f === 'off' ? 'on' : 'off')),
    flip: () => setPosition(p => (p === 'back' ? 'front' : 'back')),
    takePhoto,
  };
}
