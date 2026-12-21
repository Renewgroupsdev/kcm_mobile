import { initI18n } from '@/core/i18n';
import { logger } from '@/core/utils/logger';

/** Placeholder init steps; filled in later phases. */
async function loadFonts(): Promise<void> {}

async function initMockDb(): Promise<void> {}

/**
 * Async startup sequence. Splash hide is added when a splash package is installed.
 * @returns resolves when init is done (never rejects).
 */
export async function bootstrap(): Promise<void> {
  try {
    await loadFonts();
    await initI18n();
    await initMockDb();
  } catch (e) {
    logger.error('bootstrap failed', e);
  }
}
