import { getItem, setItem } from '@/core/storage/storage';
import { cancelNotification, scheduleLocal } from '@/core/services/notifications';
import { logger } from '@/core/utils/logger';
import { AppConfig, User } from '@/domain/models';

/** iOS keeps 64 pending local notifications; we stay under it. */
export const MAX_SCHEDULED = 60;
const KEY = 'kcm.reminders.v2';
const IST_OFFSET = '+05:30';

/** Date at HH:mm IST on the given IST date. */
export function atIst(date: string, hhmm: string): Date {
  return new Date(`${date}T${hhmm}:00${IST_OFFSET}`);
}

export interface ReminderCandidate { id: string; at: Date; title: string; body: string; /** AppNotification type: decides channel, priority and deep link. */ type: string; entityId?: string }
export interface ReminderContext { now: Date; user: User; config: AppConfig }
/** One source of reminders (follow-up calls, renewals / EMI / tax, e-way expiry, returnables ...). Providers only COLLECT; the scheduler schedules. */
export interface ReminderProvider {
  id: string;
  enabled(user: User): boolean;
  collect(ctx: ReminderContext): Promise<ReminderCandidate[]>;
}

interface Stored { userId: string; items: Record<string, string> }
export interface RunResult { scheduled: number; cancelled: number; kept: number; total: number }

const providers = new Map<string, ReminderProvider>();
export const registerReminderProvider = (p: ReminderProvider): void => { providers.set(p.id, p); };
export const reminderProviders = (): ReminderProvider[] => [...providers.values()];
const signature = (c: ReminderCandidate): string => `${c.at.toISOString()}|${c.title}|${c.body}`;

/**
 * Consolidated local reminder scheduler. Idempotent: computes the wanted set from every provider, keeps what is already scheduled
 * unchanged, cancels what is gone, schedules what is new. Never more than MAX_SCHEDULED - the nearest ones win.
 */
export async function runReminderScheduler(input: { user: User | null; config: AppConfig | null; now?: Date }): Promise<RunResult> {
  const { user, config } = input;
  const now = input.now ?? new Date();
  const empty: RunResult = { scheduled: 0, cancelled: 0, kept: 0, total: 0 };
  const prev = await getItem<Stored>(KEY);
  const prevItems = prev && user && prev.userId === user.id ? prev.items : prev?.items ?? {};
  const cancelAll = async (): Promise<RunResult> => {
    await Promise.all(Object.keys(prevItems).map(id => cancelNotification(id)));
    await setItem<Stored>(KEY, { userId: user?.id ?? '', items: {} });
    return { ...empty, cancelled: Object.keys(prevItems).length };
  };
  // Logged out, or the server sends pushes now (flag off): nothing local.
  if (!user || !config || !config.notifications.localReminders) {
    return cancelAll();
  }
  if (prev && prev.userId !== user.id) {
    await Promise.all(Object.keys(prevItems).map(id => cancelNotification(id)));
    prev.items = {};
  }

  const all: ReminderCandidate[] = [];
  for (const p of providers.values()) {
    if (!p.enabled(user)) { continue; }
    try {
      all.push(...(await p.collect({ now, user, config })));
    } catch (e) {
      logger.warn(`reminder provider ${p.id} failed`, e);
    }
  }
  const unique = new Map<string, ReminderCandidate>();
  all.filter(c => c.at.getTime() > now.getTime()).forEach(c => unique.set(c.id, c));
  const wanted = [...unique.values()].sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, MAX_SCHEDULED);

  const before = prev && prev.userId === user.id ? prev.items : {};
  const next: Record<string, string> = {};
  let scheduled = 0;
  let kept = 0;
  for (const c of wanted) {
    const sig = signature(c);
    if (before[c.id] === sig) {
      kept++;
      next[c.id] = sig;
      continue;
    }
    try {
      await scheduleLocal({ id: c.id, title: c.title, body: c.body, at: c.at, type: c.type, data: { type: c.type, ...(c.entityId ? { entityId: c.entityId } : {}) } });
      next[c.id] = sig;
      scheduled++;
    } catch (e) {
      logger.warn('schedule reminder failed', e);
    }
  }
  const gone = Object.keys(before).filter(id => !(id in next));
  await Promise.all(gone.map(id => cancelNotification(id)));
  await setItem<Stored>(KEY, { userId: user.id, items: next });
  return { scheduled, cancelled: gone.length, kept, total: wanted.length };
}
