import { AppState } from 'react-native';
import { useSessionStore } from '@/core/session/sessionStore';
import { setQuietHours } from '@/core/services/notifications';
import { logger } from '@/core/utils/logger';
import { repositories } from '@/data/repositories';
import { runReminderScheduler } from './ReminderScheduler';

export * from './ReminderScheduler';

let inFlight: Promise<unknown> | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;

/** Runs the scheduler now (single-flight). */
export function runReminders(): Promise<unknown> {
  if (inFlight) { return inFlight; }
  inFlight = (async () => {
    try {
      const user = useSessionStore.getState().user;
      const config = user ? await repositories.config.getConfig() : null;
      setQuietHours(config ? { start: config.notifications.quietStart, end: config.notifications.quietEnd } : undefined);
      return await runReminderScheduler({ user, config });
    } catch (e) {
      logger.warn('reminders run failed', e);
      return null;
    } finally {
      inFlight = null;
    }
  })();
  return inFlight;
}

/** After a mutation: run once things settle (debounced 1.5 s). */
export function requestReminderRefresh(): void {
  if (timer) { clearTimeout(timer); }
  timer = setTimeout(() => { timer = null; runReminders(); }, 1500);
}

/** App start + every return to the foreground. @returns unsubscribe */
export function startReminderTriggers(): () => void {
  runReminders();
  const sub = AppState.addEventListener('change', s => s === 'active' && runReminders());
  return () => sub.remove();
}
