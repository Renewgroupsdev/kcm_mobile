import { istDate } from '@/core/utils/date';
import dayjs from 'dayjs';

/** "GE/2026/0007". */
export function gadarNumber(serial: number, year: number): string {
  return `GE/${year}/${String(serial).padStart(4, '0')}`;
}

/**
 * Month-close lock: last month stays open until `closeDay` of this month; older months are always locked.
 * Future dates are never allowed.
 */
export function gadarDateError(date: string, now: string, closeDay: number): 'future' | 'locked' | null {
  const d = istDate(date);
  const today = istDate(now);
  if (d > today) {
    return 'future';
  }
  const thisMonth = today.slice(0, 7);
  const prevMonth = dayjs(`${thisMonth}-01`).subtract(1, 'month').format('YYYY-MM');
  const m = d.slice(0, 7);
  if (m === thisMonth) {
    return null;
  }
  return m === prevMonth && Number(today.slice(8)) <= closeDay ? null : 'locked';
}

/** Creator may edit only on the same IST day the entry was created. */
export function canEditGadar(e: { enteredBy: string; createdAt?: string }, userId: string, now: string): boolean {
  return !!e.createdAt && e.enteredBy === userId && istDate(e.createdAt) === istDate(now);
}
