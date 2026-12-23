import { useCallback, useMemo, useState } from 'react';
import { usePermission } from '@/core/permissions';
import { P } from '@/core/permissions/permissions';
import { istDate } from '@/core/utils/date';
import { useMyExpenses, useProxyExpenses } from '@/data/queries';
import { Expense } from '@/domain/models';
import { breakdownBy, daysIn, monthsIn, periodSpan, shiftAnchor, SpendPeriod, totalsByDay } from '@/domain/rules';

export type SpendWho = 'ME' | 'STAFF' | 'ALL';
type Entry = Expense & { employeeName?: string };

/** accounts.expense.analysis - spend for a day / week / month, for me, for staff, or both: totals, trend, categories, people, full list. */
export function useExpenseAnalysisViewModel(initialWho: SpendWho = 'ME') {
  const canStaff = usePermission(P.EXPENSE_PROXY);
  const [mode, setMode] = useState<SpendPeriod>('WEEK');
  const [anchor, setAnchor] = useState(istDate);
  const [who, setWho] = useState<SpendWho>(initialWho);
  const [category, setCategory] = useState<string | null>(null);
  const effectiveWho: SpendWho = canStaff ? who : 'ME';

  const span = useMemo(() => periodSpan(mode, anchor), [mode, anchor]);
  const months = useMemo(() => monthsIn(span), [span]);
  const m1 = months[0];
  const m2 = months[1] ?? months[0];
  const prevSpan = useMemo(() => periodSpan(mode, shiftAnchor(mode, anchor, -1)), [mode, anchor]);
  const prevMonths = useMemo(() => monthsIn(prevSpan), [prevSpan]);
  const p1 = prevMonths[0];
  const p2 = prevMonths[1] ?? prevMonths[0];
  const wantOwn = effectiveWho !== 'STAFF';
  const wantStaff = canStaff && effectiveWho !== 'ME';
  const own1 = useMyExpenses(m1);
  const own2 = useMyExpenses(m2);
  const staff1 = useProxyExpenses({ month: m1 }, wantStaff);
  const staff2 = useProxyExpenses({ month: m2 }, wantStaff);
  const ownP1 = useMyExpenses(p1);
  const ownP2 = useMyExpenses(p2);
  const staffP1 = useProxyExpenses({ month: p1 }, wantStaff);
  const staffP2 = useProxyExpenses({ month: p2 }, wantStaff);

  /** Entries inside a span, from the loaded months (me and / or staff). */
  const gather = useCallback((sp: { from: string; to: string }, own: (Entry[] | undefined)[], staff: (Entry[] | undefined)[]): Entry[] => {
    const map = new Map<string, Entry>();
    const add = (xs?: Entry[]) => (xs ?? []).forEach(e => map.set(e.id, e));
    if (wantOwn) { own.forEach(add); }
    if (wantStaff) { staff.forEach(add); }
    return Array.from(map.values()).filter(e => { const d = istDate(e.date); return d >= sp.from && d <= sp.to; });
  }, [wantOwn, wantStaff]);
  const items = useMemo(() => gather(span, [own1.data, own2.data], [staff1.data as Entry[] | undefined, staff2.data as Entry[] | undefined]), [gather, span, own1.data, own2.data, staff1.data, staff2.data]);
  const prevTotal = useMemo(() => gather(prevSpan, [ownP1.data, ownP2.data], [staffP1.data as Entry[] | undefined, staffP2.data as Entry[] | undefined]).filter(e => e.status !== 'REJECTED').reduce((s, e) => s + e.amount, 0), [gather, prevSpan, ownP1.data, ownP2.data, staffP1.data, staffP2.data]);

  const counted = useMemo(() => items.filter(e => e.status !== 'REJECTED'), [items]);
  const total = counted.reduce((s, e) => s + e.amount, 0);
  const perDay = useMemo(() => totalsByDay(span, counted, e => istDate(e.date)), [span, counted]);
  const days = daysIn(span).length;
  const best = perDay.reduce((b, d) => (d.total > b.total ? d : b), { date: '', total: 0 });
  const byCategory = useMemo(() => breakdownBy(counted, e => e.category), [counted]);
  const byPerson = useMemo(() => breakdownBy(counted.filter(e => e.employeeName), e => e.employeeName ?? ''), [counted]);
  const groups = useMemo(() => {
    const map = new Map<string, Entry[]>();
    items.filter(e => !category || e.category === category).forEach(e => { const k = istDate(e.date); map.set(k, [...(map.get(k) ?? []), e]); });
    return Array.from(map, ([date, list]) => ({ date, items: list, total: list.filter(i => i.status !== 'REJECTED').reduce((s, i) => s + i.amount, 0) })).sort((a, b) => b.date.localeCompare(a.date));
  }, [items, category]);

  const loading = (wantOwn && (own1.isLoading || own2.isLoading)) || (wantStaff && (staff1.isLoading || staff2.isLoading));
  const error = (wantOwn && (own1.isError || own2.isError)) || (wantStaff && (staff1.isError || staff2.isError));
  const refetch = useCallback(() => { own1.refetch(); own2.refetch(); if (wantStaff) { staff1.refetch(); staff2.refetch(); } }, [own1, own2, staff1, staff2, wantStaff]);

  return {
    canStaff, mode, setMode: (m: SpendPeriod) => { setMode(m); setCategory(null); }, who: effectiveWho, setWho, span, anchor, category, setCategory: (k: string | null) => setCategory(c => (c === k ? null : k)),
    /** Spending vs the period before (+0.25 = 25 % more); undefined when the period before had none. */
    change: prevTotal ? (total - prevTotal) / prevTotal : undefined,
    prev: () => setAnchor(a => shiftAnchor(mode, a, -1)),
    next: () => setAnchor(a => (periodSpan(mode, a).to >= istDate() ? a : shiftAnchor(mode, a, 1))),
    isCurrent: span.to >= istDate(), today: () => setAnchor(istDate()), pickDay: (d: string) => { setAnchor(d); setMode('DAY'); },
    total, count: counted.length, average: days ? Math.round(total / days) : 0, best, perDay, byCategory, byPerson, groups,
    loading, error, refetch, refreshing: own1.isRefetching,
  };
}
