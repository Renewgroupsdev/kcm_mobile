import i18n from 'i18next';
import { ENV } from '@/config/env';
import { useSessionStore } from '@/core/session/sessionStore';
import { showNow } from '@/core/services/notifications';
import { formatTime } from '@/core/utils/date';
import { logger } from '@/core/utils/logger';
import { mockDb } from '@/data/mock/db';
import { MockTelemetrySimulator, TelemetrySource } from '@/data/mock/telemetry';

let source: TelemetrySource | null = null;

/** The running simulator (Dev Menu controls it). */
export const getSimulator = (): MockTelemetrySimulator | null => (source instanceof MockTelemetrySimulator ? source : null);

/** Starts the mock telemetry while the app is open; new alerts for the signed-in recipients become a local notification. */
export function startLiveTelemetry(): void {
  if (!ENV.USE_MOCK_API || source) {
    return;
  }
  const sim = new MockTelemetrySimulator(mockDb);
  sim.onAlert(e => {
    const me = useSessionStore.getState().user;
    if (!me || mockDb.collection('notifications').count(n => n.userId === me.id && n.entityId === e.alert.id) === 0) {
      return;
    }
    const body = i18n.t(`track.alert.event.${e.alert.type}`, { vehicle: e.vehicleName, site: e.siteName ?? '', time: formatTime(e.alert.at) });
    showNow(i18n.t(`alertType.${e.alert.type}`), body, { type: 'ALERT', entityId: e.alert.id }).catch(err => logger.warn('alert notification', err));
  });
  sim.start();
  source = sim;
}

export function stopLiveTelemetry(): void {
  source?.stop();
  source = null;
}
