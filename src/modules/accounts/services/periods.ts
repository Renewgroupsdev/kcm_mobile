import dayjs from 'dayjs';
import { istDate, nowISO } from '@/core/utils/date';

export interface DateRange { from: string; to: string }
export type Period = 'THIS_MONTH' | 'LAST_MONTH' | 'THIS_YEAR' | 'LAST_YEAR' | 'ALL';
export const PERIODS: Period[] = ['THIS_MONTH', 'LAST_MONTH', 'THIS_YEAR', 'LAST_YEAR', 'ALL'];

/** Date range of a preset period (IST today as the anchor). */
export function periodRange(p: Period, now = nowISO()): DateRange {
  const t = dayjs(istDate(now));
  switch (p) {
    case 'THIS_MONTH': return { from: t.startOf('month').format('YYYY-MM-DD'), to: t.endOf('month').format('YYYY-MM-DD') };
    case 'LAST_MONTH': return { from: t.subtract(1, 'month').startOf('month').format('YYYY-MM-DD'), to: t.subtract(1, 'month').endOf('month').format('YYYY-MM-DD') };
    case 'THIS_YEAR': return { from: t.startOf('year').format('YYYY-MM-DD'), to: t.endOf('year').format('YYYY-MM-DD') };
    case 'LAST_YEAR': return { from: t.subtract(1, 'year').startOf('year').format('YYYY-MM-DD'), to: t.subtract(1, 'year').endOf('year').format('YYYY-MM-DD') };
    default: return { from: '2000-01-01', to: '2100-01-01' };
  }
}

/** The month range containing `date` shifted by n months. */
export function monthShift(range: DateRange, n: number): DateRange {
  const m = dayjs(range.from).add(n, 'month');
  return { from: m.startOf('month').format('YYYY-MM-DD'), to: m.endOf('month').format('YYYY-MM-DD') };
}

/** Escapes text for the simple HTML used in PDF reports. */
export const esc = (s: unknown): string => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);

/** Minimal HTML report (title + table) for printToPdf. */
export function htmlTable(title: string, head: string[], rows: (string | number)[][], footer?: string): string {
  const th = head.map(h => `<th style="text-align:left;border-bottom:1px solid #999;padding:4px">${esc(h)}</th>`).join('');
  const tr = rows.map(r => `<tr>${r.map(c => `<td style="padding:4px;border-bottom:1px solid #eee">${esc(c)}</td>`).join('')}</tr>`).join('');
  return `<html><body style="font-family:sans-serif;font-size:12px"><h2>${esc(title)}</h2><table style="width:100%;border-collapse:collapse"><tr>${th}</tr>${tr}</table>${footer ? `<p><b>${esc(footer)}</b></p>` : ''}</body></html>`;
}
