import { repositories as r } from '@/data/repositories';
import { istDate, nowISO } from '@/core/utils/date';
import { SCREEN } from '@/core/navigation/screenIds';
import { monthsIn, periodSpan } from '@/domain/rules';
import { WorkSummary } from '@/domain/models';

/** Normalised data every widget type renders. Resolved from `widget.dataSource`. */
export interface KpiItem { key: string; labelKey: string; value: number; format: 'money' | 'count' | 'hours'; sensitive?: boolean; tone?: 'good' | 'bad' | 'neutral' }
export interface ListRow { id: string; title: string; titleKey?: string; params2?: Record<string, string | number>; subtitle?: string; amount?: number; screenId?: string; params?: object }
/** "My report": this month's work (only for people who have work logs), overall work, and the expense balance. */
export interface ReportData {
  month: string;
  work?: { days: number; hours: number; overtime: number; totalDays: number; totalHours: number };
  expense: { balance: number; given: number; spent: number; monthSpent: number; monthlyLimit: number };
}
/** Front-office home: today's attendance counts and the expenses this user entered. */
export interface OverviewData {
  attendance: { total: number; present: number; absent: number; notMarked: number; onLeave: number };
  /** Expenses the user entered for staff. */
  expense: { todayCount: number; todayAmount: number; monthCount: number; monthAmount: number; awaiting: number };
  /** The user's own expenses this month. */
  mine: { balance: number; given: number; spent: number; staffGiven: number; monthAmount: number; weekAmount: number; todayAmount: number };
}
export interface ChartPoint { label: string; value: number }

export type WidgetData =
  | { kind: 'kpi'; items: KpiItem[] }
  | { kind: 'list'; rows: ListRow[]; emptyKey?: string; moreScreenId?: string }
  | { kind: 'chart'; data: ChartPoint[] }
  | { kind: 'strip'; count: number; screenId: string }
  | { kind: 'vehicleWork'; summary: WorkSummary }
  | { kind: 'report' } & ReportData
  | { kind: 'overview' } & OverviewData
  | { kind: 'work'; assignments: Awaited<ReturnType<typeof r.work.myAssignments>> }
  | { kind: 'none' };

const kpi = (items: KpiItem[]): WidgetData => ({ kind: 'kpi', items });
const count = (key: string, labelKey: string, value: number): KpiItem => ({ key, labelKey, value, format: 'count' });
const month = (iso: string) => iso.slice(0, 7);

type Source = (opts: { threshold?: number }) => Promise<WidgetData>;

/** One resolver per `dataSource` key. Add a line here to support a new widget feed. */
export const widgetSources: Record<string, Source> = {
  'finance.summary.month': async () => {
    const s = await r.finance.summary();
    return kpi([
      { key: 'income', labelKey: 'dash.income', value: s.income, format: 'money', sensitive: true, tone: 'good' },
      { key: 'expense', labelKey: 'dash.expense', value: s.expense, format: 'money', sensitive: true, tone: 'bad' },
      { key: 'profit', labelKey: 'dash.profit', value: s.profit, format: 'money', sensitive: true, tone: s.profit >= 0 ? 'good' : 'bad' },
    ]);
  },
  'approvals.pending': async () => {
    const list = await r.fund.inbox();
    return { kind: 'list', moreScreenId: SCREEN.approvals, emptyKey: 'dash.nothingPending', rows: list.slice(0, 5).map(f => ({ id: f.id, title: f.number, subtitle: `${f.siteName} · ${f.requesterName}`, amount: f.total, screenId: SCREEN.approvals, params: { id: f.id } })) };
  },
  'tracking.alerts.open': async () => ({ kind: 'strip', count: (await r.tracking.alerts('OPEN')).length, screenId: SCREEN.alerts }),
  'tracking.alerts.mine': async () => ({ kind: 'strip', count: (await r.tracking.alerts('OPEN')).length, screenId: SCREEN.alerts }),
  'tracking.vehicles.status': async () => {
    const f = await r.tracking.fleet();
    const working = f.filter(v => v.status === 'ONLINE' && v.engineOn).length;
    const noSignal = f.filter(v => v.status !== 'ONLINE').length;
    return { kind: 'chart', data: [{ label: 'dash.working', value: working }, { label: 'dash.idle', value: f.length - working - noSignal }, { label: 'dash.noSignal', value: noSignal }] };
  },
  'tracking.vehicles.mine': async () => kpi([count('v', 'dash.myVehicles', (await r.tracking.fleet()).length)]),
  'finance.vehicle.top5': async () => {
    const rows = (await r.finance.vehiclePnL()).sort((a, b) => b.profit - a.profit).slice(0, 5);
    return { kind: 'list', rows: rows.map(v => ({ id: v.vehicleId, title: v.vehicleName, amount: v.profit, screenId: SCREEN.vehicles, params: { id: v.vehicleId } })) };
  },
  'receivables.overdue': async () => kpi([{ key: 'overdue', labelKey: 'dash.overdue', value: (await r.billing.callList()).reduce((s, c) => s + c.balance, 0), format: 'money', sensitive: true, tone: 'bad' }]),
  'calllist.today': async () => {
    const [list, calls] = await Promise.all([r.billing.callList(), r.billing.callbacks()]);
    const today = nowISO().slice(0, 10);
    return kpi([
      count('calls', 'dash.callsToday', list.length),
      count('promised', 'dash.promisedToday', list.filter(c => c.promisedDate?.startsWith(today)).length),
      count('callbacks', 'dash.callbacksDue', calls.length),
    ]);
  },
  'reminders.due': async () => kpi([count('due', 'dash.renewalsDue', (await r.billing.dueReminders()).length)]),
  'transfers.toReceive': async () => kpi([count('t', 'dash.transfersToReceive', (await r.transfer.list()).filter(t => t.status === 'DISPATCHED' || t.status === 'IN_TRANSIT').length)]),
  'transfers.toDispatch': async () => kpi([count('t', 'dash.transfersToDispatch', (await r.transfer.list()).filter(t => t.status === 'APPROVED').length)]),
  'returnables.overdue': async () => kpi([count('t', 'dash.returnablesOverdue', (await r.transfer.list()).filter(t => t.returnOverdue).length)]),
  'gadar.month': async () => {
    const m = month(nowISO().slice(0, 10));
    return kpi([count('g', 'dash.gadarMonth', (await r.gadar.erections()).filter(e => month(e.date) === m).length)]);
  },
  'stock.low': async ({ threshold = 5 }) => kpi([count('s', 'dash.lowStock', (await r.inventory.items({ pageSize: 500 })).items.filter(i => i.totalStock <= threshold).length)]),
  'po.awaiting': async () => kpi([count('p', 'dash.poAwaiting', (await r.inventory.purchaseOrders()).filter(p => p.status !== 'CLOSED').length)]),
  'worklog.today': async () => ({ kind: 'work', assignments: await r.work.myAssignments() }),
  'report.month': async () => {
    const month = istDate().slice(0, 7);
    const [b, logs] = await Promise.all([r.hr.expenseBalance(month), r.work.logs({}).catch(() => undefined)]);
    const own = logs?.filter(l => l.endTime);
    const inMonth = own?.filter(l => istDate(l.startTime).startsWith(month)) ?? [];
    const sum = (xs: typeof inMonth, k: 'actualHours' | 'overtimeHours') => Math.round(xs.reduce((a, l) => a + (l[k] ?? 0), 0) * 10) / 10;
    return {
      kind: 'report', month,
      work: own && own.length ? { days: new Set(inMonth.map(l => istDate(l.startTime))).size, hours: sum(inMonth, 'actualHours'), overtime: sum(inMonth, 'overtimeHours'), totalDays: new Set(own.map(l => istDate(l.startTime))).size, totalHours: sum(own, 'actualHours') } : undefined,
      expense: { balance: b.balance, given: b.given, spent: b.spent, monthSpent: b.monthSpent, monthlyLimit: b.monthlyLimit },
    };
  },
  'frontoffice.overview': async () => {
    const month = istDate().slice(0, 7);
    const weekSpan = periodSpan('WEEK', istDate());
    const months = Array.from(new Set([month, ...monthsIn(weekSpan)]));
    const [day, entered, ownByMonth, bal] = await Promise.all([r.frontOffice.staff(), r.frontOffice.expenses({ month }), Promise.all(months.map(m => r.hr.myExpenses(m))), r.hr.expenseBalance(month)]);
    const own = Array.from(new Map(ownByMonth.flat().map(x => [x.id, x])).values());
    const mine = own.filter(x => x.status !== 'REJECTED');
    const inWeek = mine.filter(x => istDate(x.date) >= weekSpan.from && istDate(x.date) <= weekSpan.to);
    const today = entered.filter(x => istDate(x.createdAt) === istDate());
    const sum = (xs: { amount: number }[]) => xs.reduce((a, x) => a + x.amount, 0);
    return {
      kind: 'overview', attendance: day.summary,
      expense: { todayCount: today.length, todayAmount: sum(today), monthCount: entered.length, monthAmount: sum(entered), awaiting: entered.filter(x => x.status === 'SUBMITTED').length },
      mine: { balance: bal.balance, given: bal.given, spent: bal.spent, staffGiven: bal.staffGiven, monthAmount: sum(mine.filter(x => istDate(x.date).startsWith(month))), weekAmount: sum(inWeek), todayAmount: sum(mine.filter(x => istDate(x.date) === istDate())) },
    };
  },
  'frontoffice.work': async () => ({ kind: 'vehicleWork', summary: await r.frontOffice.workSummary() }),
  'notifications.recent': async () => {
    const n = await r.notification.list();
    return { kind: 'list', rows: n.slice(0, 5).map(x => ({ id: x.id, title: '', titleKey: x.titleKey, params2: x.bodyParams, screenId: SCREEN.notifications })), moreScreenId: SCREEN.notifications };
  },
  'payslip.last': async () => {
    const p = (await r.hr.myPayslips())[0];
    return { kind: 'list', rows: p ? [{ id: p.id, title: p.month, amount: p.net, screenId: SCREEN.payslips, params: { id: p.id } }] : [] };
  },
  static: async () => ({ kind: 'none' }),
};

export const fetchWidgetData = (dataSource: string, opts: { threshold?: number } = {}): Promise<WidgetData> =>
  (widgetSources[dataSource] ?? (async () => ({ kind: 'none' }) as WidgetData))(opts);
