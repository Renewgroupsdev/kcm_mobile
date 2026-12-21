import dayjs, { Dayjs } from 'dayjs';
import utc from 'dayjs/plugin/utc';

dayjs.extend(utc);

/** India has no DST, so a fixed +05:30 offset is exact. (dayjs/plugin/timezone breaks on Hermes: Intl parsing gives Invalid Date.) */
export const IST_OFFSET_MIN = 330;
const tz = (d?: string | Date | Dayjs): Dayjs => dayjs(d).utcOffset(IST_OFFSET_MIN);

/** Current instant as UTC ISO string. */
export function nowISO(): string {
  return dayjs().utc().toISOString();
}

/** "05 Nov 2026" in Asia/Kolkata. */
export function formatDate(iso: string): string {
  return tz(iso).format('DD MMM YYYY');
}

/** "05 Nov 2026, 09:00 AM" in Asia/Kolkata. */
export function formatDateTime(iso: string): string {
  return tz(iso).format('DD MMM YYYY, hh:mm A');
}

/** "09:00 AM" in Asia/Kolkata. */
export function formatTime(iso: string): string {
  return tz(iso).format('hh:mm A');
}

/** Hours between two ISO instants, rounded to 2 decimals. */
export function diffHours(startISO: string, endISO: string): number {
  const minutes = dayjs(endISO).diff(dayjs(startISO), 'minute', true);
  return Math.round((minutes / 60) * 100) / 100;
}

/** Whole IST calendar days from a to b (negative if b is earlier). */
export function daysBetween(aISO: string, bISO: string): number {
  return tz(bISO).startOf('day').diff(tz(aISO).startOf('day'), 'day');
}

/** True if the due date (IST day) is before today (IST). */
export function isOverdue(dueISO: string): boolean {
  return tz(dueISO).startOf('day').isBefore(tz().startOf('day'));
}

/** Start of the IST day containing the instant (default now), as UTC ISO. */
export function startOfDayIST(iso?: string): string {
  return tz(iso).startOf('day').utc().toISOString();
}

/** IST calendar date "YYYY-MM-DD" of the instant (default now). */
export function istDate(iso?: string): string {
  return tz(iso).format('YYYY-MM-DD');
}

/** IST date `n` days before today. */
export function daysAgoIST(n: number): string {
  return tz().subtract(n, 'day').format('YYYY-MM-DD');
}

/** "08:30" for a duration in ms. */
export function formatElapsed(ms: number): string {
  const m = Math.max(0, Math.floor(ms / 60000));
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}
