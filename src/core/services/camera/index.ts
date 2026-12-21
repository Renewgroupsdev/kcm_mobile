import { launchCamera, launchImageLibrary, ImagePickerResponse } from 'react-native-image-picker';
import { PhotoValue } from '@/domain/models/common';
import { nowISO } from '@/core/utils/date';
import { getCurrentPosition } from '@/core/services/location';

const OPTIONS = { mediaType: 'photo' as const, quality: 0.7 as const, maxWidth: 1280, maxHeight: 1280, saveToPhotos: false };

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
  return toPhoto(await launchCamera(OPTIONS));
}

/** Gallery fallback. */
export async function pickPhoto(): Promise<PhotoValue | null> {
  return toPhoto(await launchImageLibrary(OPTIONS));
}

type Scanner = () => Promise<string | null>;
let scanner: Scanner | null = null;

/** Registers the barcode scanner implementation (camera scanner screen, added in the inventory phase). */
export function registerBarcodeScanner(fn: Scanner | null): void {
  scanner = fn;
}

/** True when a scanner is registered. */
export function hasBarcodeScanner(): boolean {
  return scanner != null;
}

/** Opens the scanner. @returns the code or null. */
export async function scanBarcode(): Promise<string | null> {
  return scanner ? scanner() : null;
}
export * from './haptics';
export * from './scannerStore';
export * from './useLiveCamera';
