import { Platform } from 'react-native';
import { repositories } from '@/data/repositories';
import { logger } from '@/core/utils/logger';

/** Returns the FCM (Android) / APNs-via-FCM (iOS) token, or null while no push SDK is installed. */
export type PushTokenProvider = () => Promise<string | null>;
let provider: PushTokenProvider = async () => null;

/** Plug in @react-native-firebase/messaging here once the Firebase project exists (see docs/API_SWAP_GUIDE.md). */
export function setPushTokenProvider(p: PushTokenProvider): void {
  provider = p;
}

/** Registers this phone with the backend (POST /devices/register). Safe to call on every login / app start. @returns true when registered. */
export async function registerForPush(): Promise<boolean> {
  try {
    const token = await provider();
    if (!token) {
      return false;
    }
    await repositories.notification.registerDevice({ token, platform: Platform.OS === 'ios' ? 'ios' : 'android' });
    return true;
  } catch (e) {
    logger.warn('push registration failed', e);
    return false;
  }
}
