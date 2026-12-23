import dayjs from 'dayjs';

export type SpendPeriod = 'DAY' | 'WEEK' | 'MONTH';
export interface DateSpan { from: string; to: string }
export interface SpendShare { key: string; total: number; count: number; share: number }

const FMT = 'YYYY-MM-DD';

/** The day, the Monday-to-Sunday week, or the calendar month that holds `anchor` (YYYY-MM-DD, IST days). */
export function periodSpan(mode: SpendPeriod, anchor: string): DateSpan {
  const d = dayjs(anchor);
  if (mode === 'DAY') {
    return { from: anchor, to: anchor };
  }
  if (mode === 'WEEK') {
    const monday = d.subtract((d.day() + 6) % 7, 'day');
    return { from: monday.format(FMT), to: monday.add(6, 'day').format(FMT) };
  }
  return { from: d.startOf('month').format(FMT), to: d.endOf('month').format(FMT) };
}

/** Moves the anchor one period back (-1) or forward (+1). */
export function shiftAnchor(mode: SpendPeriod, anchor: string, n: number): string {
  const d = dayjs(anchor);
  return (mode === 'DAY' ? d.add(n, 'day') : mode === 'WEEK' ? d.add(n * 7, 'day') : d.add(n, 'month')).format(FMT);
}

/** Every day of the span, in order. */
export function daysIn(span: DateSpan): string[] {
  const out: string[] = [];
  for (let d = dayjs(span.from); !d.isAfter(dayjs(span.to), 'day'); d = d.add(1, 'day')) {
    out.push(d.format(FMT));
  }
  return out;
}

/** The YYYY-MM months a span touches (a week can cross two). */
export const monthsIn = (span: DateSpan): string[] => Array.from(new Set([span.from.slice(0, 7), span.to.slice(0, 7)]));

/** Total per day (every day of the span is present, empty days are 0). */
export function totalsByDay<T extends { amount: number }>(span: DateSpan, items: T[], dayOf: (i: T) => string): { date: string; total: number }[] {
  const map = new Map(daysIn(span).map(d => [d, 0]));
  items.forEach(i => { const k = dayOf(i); if (map.has(k)) { map.set(k, (map.get(k) ?? 0) + i.amount); } });
  return Array.from(map, ([date, total]) => ({ date, total }));
}

/** Groups by a key; biggest first. `share` is 0..1 of the grand total. */
export function breakdownBy<T extends { amount: number }>(items: T[], keyOf: (i: T) => string): SpendShare[] {
  const sum = items.reduce((s, i) => s + i.amount, 0);
  const map = new Map<string, { total: number; count: number }>();
  items.forEach(i => { const k = keyOf(i); const c = map.get(k) ?? { total: 0, count: 0 }; map.set(k, { total: c.total + i.amount, count: c.count + 1 }); });
  return Array.from(map, ([key, v]) => ({ key, ...v, share: sum ? v.total / sum : 0 })).sort((a, b) => b.total - a.total);
}
