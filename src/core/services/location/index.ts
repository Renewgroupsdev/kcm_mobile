import { PermissionsAndroid, Platform } from 'react-native';
import Geolocation from 'react-native-geolocation-service';
import { GeoPoint } from '@/domain/models/common';
import { logger } from '@/core/utils/logger';

/** Asks for foreground location permission. @returns true when granted. */
export async function ensureLocationPermission(): Promise<boolean> {
  if (Platform.OS === 'ios') {
    return (await Geolocation.requestAuthorization('whenInUse')) === 'granted';
  }
  const res = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);
  return res === PermissionsAndroid.RESULTS.GRANTED;
}

/**
 * Current position (best effort).
 * @returns null if permission is denied, GPS is off or it times out.
 */
export async function getCurrentPosition(timeoutMs = 8000): Promise<GeoPoint | null> {
  try {
    if (!(await ensureLocationPermission())) {
      return null;
    }
    return await new Promise<GeoPoint | null>(resolve => {
      Geolocation.getCurrentPosition(
        p => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }),
        e => {
          logger.warn('location failed', e.message);
          resolve(null);
        },
        { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 10000 },
      );
    });
  } catch (e) {
    logger.warn('location error', e);
    return null;
  }
}
export * from './geo';
