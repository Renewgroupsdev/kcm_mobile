import { SCREEN } from './screenIds';

export type NotificationChannelId = 'approvals' | 'alerts' | 'reminders' | 'general';
/** critical = delivered even in quiet hours. */
export type NotificationPriority = 'critical' | 'normal' | 'low';
export interface NotificationRoute { screenId: string; icon: string; priority: NotificationPriority; channel: NotificationChannelId; /** Param name that receives entityId (default `id`). */ param?: string }

/**
 * AppNotification.type -> where a tap goes, icon, priority and Android channel. Screens never switch on the type:
 * add a row here for a new notification type. Approvals always open the DETAIL screen (no approve from the notification: financial safety).
 */
export const NOTIFICATION_CONFIG: Record<string, NotificationRoute> = {
  FUND_PENDING_STAGE: { screenId: SCREEN.fundDetail, icon: 'cash-check', priority: 'normal', channel: 'approvals' },
  FUND_REJECTED: { screenId: SCREEN.fundDetail, icon: 'cash-remove', priority: 'normal', channel: 'approvals' },
  MOVEMENT_SPECIAL_PENDING: { screenId: SCREEN.movementDetail, icon: 'truck-check', priority: 'normal', channel: 'approvals' },
  EWAY_EXPIRING: { screenId: SCREEN.movementDetail, icon: 'file-clock', priority: 'critical', channel: 'reminders' },
  CALL_BACK_DUE: { screenId: SCREEN.callListCustomer, icon: 'phone-callback', priority: 'normal', channel: 'reminders' },
  PROMISE_DUE: { screenId: SCREEN.callListCustomer, icon: 'handshake', priority: 'normal', channel: 'reminders' },
  DAILY_CALL_LIST: { screenId: SCREEN.callList, icon: 'phone-in-talk', priority: 'low', channel: 'reminders' },
  EMI_DUE: { screenId: SCREEN.reminders, icon: 'bank', priority: 'normal', channel: 'reminders' },
  RENEWAL_DUE: { screenId: SCREEN.reminders, icon: 'calendar-clock', priority: 'normal', channel: 'reminders' },
  TAX_WINDOW_OPEN: { screenId: SCREEN.reminders, icon: 'file-document-alert', priority: 'normal', channel: 'reminders' },
  OVERTIME_RECORDED: { screenId: SCREEN.worklog, icon: 'clock-plus-outline', priority: 'low', channel: 'general' },
  WORK_ASSIGNED: { screenId: SCREEN.worklog, icon: 'crane', priority: 'normal', channel: 'general' },
  EXPENSE_ENTERED: { screenId: SCREEN.expenses, icon: 'receipt-text-check', priority: 'normal', channel: 'general' },
  PR_PENDING: { screenId: SCREEN.prDetail, icon: 'cart-check', priority: 'normal', channel: 'approvals' },
  PR_DECIDED: { screenId: SCREEN.prDetail, icon: 'cart-outline', priority: 'low', channel: 'general' },
  TRANSFER_PENDING: { screenId: SCREEN.transferDetail, icon: 'swap-horizontal', priority: 'normal', channel: 'approvals' },
  TRANSFER_INCOMING: { screenId: SCREEN.transferDetail, icon: 'truck-delivery', priority: 'normal', channel: 'general' },
  TRANSFER_DISCREPANCY: { screenId: SCREEN.transferDetail, icon: 'alert-circle-outline', priority: 'critical', channel: 'alerts' },
  RETURNABLE_OVERDUE: { screenId: SCREEN.returnables, icon: 'clock-alert-outline', priority: 'normal', channel: 'reminders' },
  TRACKING_ALERT: { screenId: SCREEN.alertDetail, icon: 'bell-alert', priority: 'critical', channel: 'alerts' },
  ALERT_REASON_REQUESTED: { screenId: SCREEN.alertDetail, icon: 'bell-ring', priority: 'critical', channel: 'alerts' },
};

/** Types the mock / server already sends -> canonical type above. Remove an alias once the server is renamed. */
const ALIASES: Record<string, string> = {
  FUND_STAGE: 'FUND_PENDING_STAGE', FUND_RESULT: 'FUND_REJECTED', MOVEMENT: 'MOVEMENT_SPECIAL_PENDING', ALERT: 'TRACKING_ALERT',
  CALLBACK: 'CALL_BACK_DUE', CALLBACK_LIST: 'DAILY_CALL_LIST', REMINDER: 'RENEWAL_DUE', WORK: 'WORK_ASSIGNED', OVERTIME: 'OVERTIME_RECORDED',
  TRANSFER: 'TRANSFER_PENDING', PURCHASE_REQ: 'PR_PENDING', RETURNABLE: 'RETURNABLE_OVERDUE',
};

const FALLBACK: NotificationRoute = { screenId: SCREEN.notifications, icon: 'bell-outline', priority: 'low', channel: 'general' };

export function routeFor(type: string): NotificationRoute {
  const t = ALIASES[type] ?? type;
  if (NOTIFICATION_CONFIG[t]) { return NOTIFICATION_CONFIG[t]; }
  return t.startsWith('TRACKING_ALERT_') ? NOTIFICATION_CONFIG.TRACKING_ALERT : FALLBACK;
}

/** Target screen + params for a tapped notification. */
export function resolveNotification(type: string, entityId?: string): NotificationRoute & { params?: Record<string, string> } {
  const r = routeFor(type);
  return { ...r, params: entityId && r.screenId !== SCREEN.notifications ? { [r.param ?? 'id']: entityId } : undefined };
}

export interface QuietHours { start: string; end: string }
export const DEFAULT_QUIET_HOURS: QuietHours = { start: '21:00', end: '07:00' };
const toMin = (hhmm: string): number => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

/** Minute of day in IST for an instant. */
export function istMinuteOfDay(d: Date): number {
  const m = (d.getUTCHours() * 60 + d.getUTCMinutes() + 330) % 1440;
  return m;
}

/** True when `at` falls in the quiet window (default 21:00-07:00 IST, wraps midnight). */
export function inQuietHours(at: Date, q: QuietHours = DEFAULT_QUIET_HOURS): boolean {
  const m = istMinuteOfDay(at);
  const s = toMin(q.start);
  const e = toMin(q.end);
  return s <= e ? m >= s && m < e : m >= s || m < e;
}

/** Critical notifications ignore quiet hours. */
export function mayDeliverAt(priority: NotificationPriority, at: Date, q?: QuietHours): boolean {
  return priority === 'critical' || !inQuietHours(at, q);
}

/** First instant at/after `at` that is outside quiet hours (the quiet window's end, IST). */
export function nextAllowedTime(at: Date, q: QuietHours = DEFAULT_QUIET_HOURS): Date {
  if (!inQuietHours(at, q)) { return at; }
  const e = toMin(q.end);
  const m = istMinuteOfDay(at);
  const add = ((e - m + 1440) % 1440) || 1440;
  return new Date(Math.floor(at.getTime() / 60_000) * 60_000 + add * 60_000);
}
