import notifee, { AndroidImportance, EventType, TimestampTrigger, TriggerType } from '@notifee/react-native';
import { inQuietHours, mayDeliverAt, nextAllowedTime, NotificationChannelId, NotificationPriority, QuietHours, routeFor } from '@/core/navigation/notificationRouter';
import { logger } from '@/core/utils/logger';

interface ChannelDef { name: string; importance: AndroidImportance; sound: boolean }
const CHANNELS: Record<NotificationChannelId, ChannelDef> = {
  approvals: { name: 'Approvals', importance: AndroidImportance.HIGH, sound: true },
  alerts: { name: 'Alerts', importance: AndroidImportance.HIGH, sound: true },
  reminders: { name: 'Reminders', importance: AndroidImportance.DEFAULT, sound: true },
  general: { name: 'General', importance: AndroidImportance.LOW, sound: false },
};
const channelId = (c: NotificationChannelId): string => `kcm-${c}`;

let quiet: QuietHours | undefined;
/** Quiet hours come from AppConfig.notifications (set after the config loads). */
export function setQuietHours(q: QuietHours | undefined): void {
  quiet = q;
}

async function ensureChannel(c: NotificationChannelId): Promise<string> {
  const d = CHANNELS[c];
  return notifee.createChannel({ id: channelId(c), name: d.name, importance: d.importance, sound: d.sound ? 'default' : undefined });
}

/** Creates the Android channels and the iOS categories. Call once at startup. "Approve" is deliberately NOT an action: approvals open the detail screen. */
export async function setupNotifications(): Promise<void> {
  try {
    await Promise.all((Object.keys(CHANNELS) as NotificationChannelId[]).map(ensureChannel));
    await notifee.setNotificationCategories([
      { id: 'callback', actions: [{ id: 'call', title: 'Call', foreground: true }] },
      { id: 'default', actions: [] },
    ]);
  } catch (e) {
    logger.warn('notification setup', e);
  }
}

/** Asks notification permission (Android 13+/iOS). @returns true when allowed. */
export async function requestNotificationPermission(): Promise<boolean> {
  const s = await notifee.requestPermission();
  return s.authorizationStatus >= 1;
}

export interface LocalNotification { id?: string; title: string; body: string; data?: Record<string, string>; type?: string; priority?: NotificationPriority; channel?: NotificationChannelId }

const resolve = (n: LocalNotification): { channel: NotificationChannelId; priority: NotificationPriority; category: string } => {
  const r = n.type ? routeFor(n.type) : undefined;
  return { channel: n.channel ?? r?.channel ?? 'general', priority: n.priority ?? r?.priority ?? 'normal', category: n.type === 'CALL_BACK_DUE' || n.type === 'CALLBACK' ? 'callback' : 'default' };
};

/** Schedules a local reminder at `at`. Non-critical ones inside quiet hours move to the end of quiet hours. @returns the notification id. */
export async function scheduleLocal(input: LocalNotification & { at: Date }): Promise<string> {
  const r = resolve(input);
  const at = mayDeliverAt(r.priority, input.at, quiet) ? input.at : nextAllowedTime(input.at, quiet);
  const ch = await ensureChannel(r.channel);
  const trigger: TimestampTrigger = { type: TriggerType.TIMESTAMP, timestamp: at.getTime() };
  return notifee.createTriggerNotification(
    { id: input.id, title: input.title, body: input.body, data: { ...input.data, ...(input.type ? { type: input.type } : {}) }, ios: { categoryId: r.category }, android: { channelId: ch, pressAction: { id: 'default' } } },
    trigger,
  );
}

/** Shows a notification now; non-critical ones are dropped in quiet hours (they stay in the in-app list). @returns the id, or null when suppressed. */
export async function showNow(title: string, body: string, data?: Record<string, string>): Promise<string | null> {
  const r = resolve({ title, body, type: data?.type });
  if (!mayDeliverAt(r.priority, new Date(), quiet)) {
    return null;
  }
  const ch = await ensureChannel(r.channel);
  return notifee.displayNotification({ title, body, data, ios: { categoryId: r.category }, android: { channelId: ch, pressAction: { id: 'default' } } });
}

export async function cancelNotification(id: string): Promise<void> {
  await notifee.cancelNotification(id);
}

export const isQuietNow = (): boolean => inQuietHours(new Date(), quiet);

/** Ids of notifications currently scheduled (for the 60 cap). */
export async function scheduledIds(): Promise<string[]> {
  return notifee.getTriggerNotificationIds();
}

/**
 * Calls `onOpen(data)` when the user taps a notification (foreground + cold start).
 * @returns unsubscribe
 */
export function registerNotificationTapHandler(onOpen: (data: Record<string, string>) => void): () => void {
  notifee.getInitialNotification().then(n => n?.notification.data && onOpen(n.notification.data as Record<string, string>)).catch(e => logger.warn('initial notification', e));
  return notifee.onForegroundEvent(({ type, detail }) => {
    if (type === EventType.PRESS && detail.notification?.data) {
      onOpen(detail.notification.data as Record<string, string>);
    }
  });
}
