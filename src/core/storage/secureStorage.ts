import * as Keychain from 'react-native-keychain';
import { logger } from '@/core/utils/logger';

/** Secrets (session / token) live in the Android Keystore / iOS Keychain, never in AsyncStorage. */
const service = (key: string): string => `kcm.secure.${key}`;

export async function getSecure<T>(key: string): Promise<T | null> {
  try {
    const r = await Keychain.getGenericPassword({ service: service(key) });
    return r ? (JSON.parse(r.password) as T) : null;
  } catch (e) {
    logger.warn('secure read failed', e);
    return null;
  }
}

export async function setSecure<T>(key: string, value: T): Promise<void> {
  await Keychain.setGenericPassword(key, JSON.stringify(value), { service: service(key), accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY });
}

export async function removeSecure(key: string): Promise<void> {
  await Keychain.resetGenericPassword({ service: service(key) });
}
