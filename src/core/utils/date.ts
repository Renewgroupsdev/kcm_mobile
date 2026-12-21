import dayjs, { Dayjs } from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import { ENV } from '@/config/env';

dayjs.extend(utc);
dayjs.extend(timezone);

const tz = (d?: string | Date | Dayjs): Dayjs => dayjs(d).tz(ENV.TIMEZONE);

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
