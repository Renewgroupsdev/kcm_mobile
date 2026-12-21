import { Paise } from '../models/common';
import { CallListItem, CallbackItem } from '../models/views';
import { daysBetween, istDate } from '@/core/utils/date';

export type CallFilter = 'ALL' | 'PROMISED_TODAY' | 'CALLBACK_DUE' | 'MISSED' | 'NOT_CALLED' | 'OVER_30' | 'OVER_60';
export type CallSort = 'OVERDUE' | 'AMOUNT' | 'NAME';
export const CALL_FILTERS: CallFilter[] = ['ALL', 'PROMISED_TODAY', 'CALLBACK_DUE', 'MISSED', 'NOT_CALLED', 'OVER_30', 'OVER_60'];

/** Pure filter for the daily call list. `now` is an ISO instant. */
export function matchesCallFilter(i: CallListItem, f: CallFilter, now: string): boolean {
  switch (f) {
    case 'PROMISED_TODAY': return !!i.promisedDate && istDate(i.promisedDate) === istDate(now) && i.lastResult === 'PROMISED';
    case 'CALLBACK_DUE': return !!i.callbackAt && i.callbackAt <= now && !i.calledToday;
    case 'MISSED': return i.promiseMissed;
    case 'NOT_CALLED': return !i.calledToday;
    case 'OVER_30': return i.overdueDays > 30;
    case 'OVER_60': return i.overdueDays > 60;
    default: return true;
  }
}

export function sortCallList(items: CallListItem[], sort: CallSort): CallListItem[] {
  const a = [...items];
  if (sort === 'AMOUNT') {
    return a.sort((x, y) => y.dueNow - x.dueNow);
  }
  if (sort === 'NAME') {
    return a.sort((x, y) => x.customerName.localeCompare(y.customerName));
  }
  return a.sort((x, y) => y.overdueDays - x.overdueDays);
}

export interface CallListSummary { customers: number; totalDueNow: Paise; called: number; missedPromises: number }

export function summarizeCallList(items: CallListItem[]): CallListSummary {
  return {
    customers: items.length,
    totalDueNow: items.reduce((s, i) => s + i.dueNow, 0),
    called: items.filter(i => i.calledToday).length,
    missedPromises: items.filter(i => i.promiseMissed).length,
  };
}

export type CallbackGroup = 'OVERDUE' | 'TODAY' | 'TOMORROW' | 'LATER';

export function callbackGroup(cb: Pick<CallbackItem, 'callbackAt'>, now: string): CallbackGroup {
  const d = daysBetween(istDate(now), istDate(cb.callbackAt));
  if (d < 0 || (d === 0 && (cb.callbackAt as string) < now)) {
    return 'OVERDUE';
  }
  return d === 0 ? 'TODAY' : d === 1 ? 'TOMORROW' : 'LATER';
}
