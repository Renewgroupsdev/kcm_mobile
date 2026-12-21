import dayjs from 'dayjs';
import { daysBetween, nowISO } from '@/core/utils/date';
import { ISODate } from '@/domain/models';

export interface TaxReminderConfig { periodDays: number; fromDay: number; toDay: number }

/** Vehicle tax is renewed every periodDays (45). Reminders run from day 30 to day 40. */
export function taxReminderWindow(periodStartISO: ISODate, cfg: TaxReminderConfig): { from: ISODate; to: ISODate; dueOn: ISODate } {
  const s = dayjs(periodStartISO);
  return {
    from: s.add(cfg.fromDay, 'day').toISOString(),
    to: s.add(cfg.toDay, 'day').toISOString(),
    dueOn: s.add(cfg.periodDays, 'day').toISOString(),
  };
}

/** True when `today` is inside the reminder window (inclusive, by IST calendar day). */
export function isTaxReminderActive(periodStartISO: ISODate, cfg: TaxReminderConfig, todayISO: ISODate = nowISO()): boolean {
  const day = daysBetween(periodStartISO, todayISO);
  return day >= cfg.fromDay && day <= cfg.toDay;
}

/** Due within `leadDays` days (overdue also counts). */
export function isDueSoon(dueISO: ISODate, leadDays: number, todayISO: ISODate = nowISO()): boolean {
  return daysBetween(todayISO, dueISO) <= leadDays;
}
