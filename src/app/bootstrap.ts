import { ENV } from '@/config/env';
import { loadOutbox } from '@/core/api';
import { initI18n } from '@/core/i18n';
import { useThemePreference } from '@/core/theme';
import { restoreSession } from '@/core/session/authService';
import { registerAllScreens } from '@/modules';
import { setAfterMutationHook } from '@/core/api';
import { requestReminderRefresh } from '@/core/services/reminders';
import { setupNotifications } from '@/core/services/notifications';
import { registerReminderProviders } from '@/modules/reminders';
import { startLiveTelemetry } from '@/modules/tracking/services/liveTelemetry';
import { logger } from '@/core/utils/logger';
import { mockDb } from '@/data/mock/db';
import { seedDatabase } from '@/data/mock/seed';

/** Placeholder init step; fonts load natively via the vector-icons package. */
async function loadFonts(): Promise<void> {}

/** Opens the mock DB (seeds on first launch), restores the session (user + permissions) and the offline queue. */
async function initData(): Promise<void> {
  if (ENV.USE_MOCK_API) {
    await mockDb.init(seedDatabase);
  }
  await useThemePreference.getState().load();
  await restoreSession();
  await loadOutbox();
}

/**
 * Async startup sequence. Splash hide is added when a splash package is installed.
 * @returns resolves when init is done (never rejects).
 */
export async function bootstrap(): Promise<void> {
  try {
    registerAllScreens();
    registerReminderProviders();
    setAfterMutationHook(requestReminderRefresh);
    setupNotifications();
    await loadFonts();
    await initI18n();
    await initData();
    startLiveTelemetry();
  } catch (e) {
    logger.error('bootstrap failed', e);
  }
}
