import { PermissionsAndroid, Platform } from 'react-native';
import { i18n } from '@/core/i18n';
import { toast } from '@/core/ui/toastStore';
import { DataScanner, TargetBarcodeFormat } from 'react-native-data-scanner';
import { launchCamera, launchImageLibrary, ImagePickerResponse } from 'react-native-image-picker';
import { PhotoValue } from '@/domain/models/common';
import { nowISO } from '@/core/utils/date';
import { getCurrentPosition } from '@/core/services/location';

const OPTIONS = { mediaType: 'photo' as const, quality: 0.7 as const, maxWidth: 1280, maxHeight: 1280, saveToPhotos: false };

/** Thrown when the user refuses camera access. */
export class CameraPermissionError extends Error {
  constructor() {
    super('camera permission denied');
    this.name = 'CameraPermissionError';
  }
}

/** Thrown when the device has no usable camera. */
export class CameraUnavailableError extends Error {
  constructor() {
    super('camera unavailable');
    this.name = 'CameraUnavailableError';
  }
}

/**
 * Asks for camera access. Android: the manifest declares CAMERA (live camera + scanner need it), and when it is declared the
 * system camera app can only be opened after it is granted, so ask first. iOS asks by itself (NSCameraUsageDescription).
 */
export async function ensureCameraPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return true;
  }
  const res = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA);
  return res === PermissionsAndroid.RESULTS.GRANTED;
}

async function toPhoto(res: ImagePickerResponse): Promise<PhotoValue | null> {
  const uri = res.assets?.[0]?.uri;
  if (res.didCancel || !uri) {
    return null;
  }
  const capturedAt = nowISO();
  const pos = await getCurrentPosition();
  return { uri, capturedAt, lat: pos?.lat, lng: pos?.lng };
}

/** Opens the camera, returns the compressed photo with time + GPS. null if cancelled. */
export async function capturePhoto(): Promise<PhotoValue | null> {
  if (!(await ensureCameraPermission())) {
    throw new CameraPermissionError();
  }
  const res = await launchCamera(OPTIONS);
  if (res.errorCode === 'permission') {
    throw new CameraPermissionError();
  }
  if (res.errorCode === 'camera_unavailable') {
    throw new CameraUnavailableError();
  }
  return toPhoto(res);
}

/** Gallery fallback. */
export async function pickPhoto(): Promise<PhotoValue | null> {
  return toPhoto(await launchImageLibrary(OPTIONS));
}

const FORMATS: TargetBarcodeFormat[] = ['qr', 'code-128', 'code-39', 'code-93', 'ean-13', 'ean-8', 'itf', 'upc-a', 'upc-e', 'codabar', 'data-matrix', 'pdf-417', 'aztec'];

/**
 * Opens the phone's own scanner (Android: Google code scanner, iOS 16+: VisionKit). It needs NO camera permission.
 * @returns the code, or null when the user cancels or the phone cannot scan (a message tells the user to type the code).
 */
export async function scanBarcode(): Promise<string | null> {
  try {
    const code = await DataScanner.scanBarcode({ targetFormats: FORMATS, enableAutoZoom: true });
    return code.value?.trim() || null;
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    if (!/cancel|decoded string value/i.test(message)) {
      toast.error(i18n.t('scanner.unsupported'));
    }
    return null;
  }
}
export * from './haptics';
export * from './useLiveCamera';
