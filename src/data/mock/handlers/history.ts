import dayjs from 'dayjs';
import { errors } from '@/core/api/errors';
import { P } from '@/core/permissions';
import { daysBetween, diffHours, istDate, nowISO } from '@/core/utils/date';
import { billBalance } from '@/domain/rules';
import { Bill, User, Vehicle, WorkLog } from '@/domain/models';
import {
  CustomerBillsTab, CustomerCallsTab, CustomerSearchItem, CustomerSiteNode, CustomerSiteVehicle, CustomerSitesTab, CustomerSummaryTab, CustomerVehiclesTab,
  SiteWorkLogRow, VehicleExpensesTab, VehicleOverviewTab, VehicleSearchItem, VehicleServiceTab, VehicleSiteRow, VehicleSitesTab, VehicleTrackingTab,
} from '@/domain/models/history';
import { MockDatabase } from '../db';
import { simNow } from '../telemetry/clock';
import { callsOf, missedPromise } from './billing';
import { liftsTab } from './lifts';
import { vehicleMonthPnL } from './finance';
import { Range, rangeOf } from './pnl';
import { Route } from './types';
import { inScope } from './util';

/** Work-history-only users (front office): vehicle search + overview + sites + day logs. No service, documents, loans, expenses, tracking, finance. */
const workOnly = (u: User): boolean => !u.permissions.includes(P.VEHICLE_HISTORY);
const amounts = (u: User) => u.permissions.includes(P.FINANCE_AMOUNTS);
const r1 = (n: number) => Math.round(n * 100) / 100;
const personName = (db: MockDatabase, id: string | undefined) => (id ? db.collection('users').get(id)?.name ?? db.collection('employees').get(id)?.name : undefined);

/** Removes amount fields so users without finance.amounts.view never receive them (defence in depth). */
function strip<T extends object>(o: T, keys: string[], allowed: boolean): T {
  if (allowed) {
    return o;
  }
  const c = { ...o } as Record<string, unknown>;
  keys.forEach(k => delete c[k]);
  return c as T;
}

function vehicleLogs(db: MockDatabase, vehicleId: string, r: Range, siteId?: string): WorkLog[] {
  return db.collection('workLogs').where(l => l.vehicleId === vehicleId && istDate(l.startTime) >= r.from && istDate(l.startTime) <= r.to && (!siteId || l.siteId === siteId));
}

/** Bills of a site, optionally filtered to a customer. */
const siteBills = (db: MockDatabase, siteId: string, customerId?: string): Bill[] => db.collection('bills').where(b => b.siteId === siteId && (!customerId || b.customerId === customerId));
const billTotals = (bills: Bill[]) => ({
  billed: bills.reduce((s, b) => s + b.total, 0), received: bills.reduce((s, b) => s + b.received, 0), pending: bills.reduce((s, b) => s + billBalance(b).totalPending, 0),
});

function vehicleSearch(db: MockDatabase, u: User, q: Record<string, unknown>): VehicleSearchItem[] {
  const s = String(q.search ?? '').trim().toLowerCase();
  return db.collection('vehicles').where(v =>
    inScope(u.scope.vehicleIds, v.id)
    && (!s || [v.name, v.regNo ?? '', v.chassisNo].some(x => x.toLowerCase().includes(s)))
    && (!q.type || v.type === q.type) && (!q.status || v.status === q.status)
    && (!q.siteId || v.currentAssignment?.siteId === q.siteId) && (!q.customerId || v.currentAssignment?.customerId === q.customerId))
    .map(v => {
      const last = v.devices.gps ? db.collection('readings').where(x => x.vehicleId === v.id && x.ts <= nowISO()).sort((a, b) => b.ts.localeCompare(a.ts))[0] : undefined;
      const item: VehicleSearchItem = {
        ...v, siteName: db.collection('sites').get(v.currentAssignment?.siteId ?? '')?.name, customerName: db.collection('customers').get(v.currentAssignment?.customerId ?? '')?.name,
        operatorName: personName(db, v.currentAssignment?.operatorId), engineOn: last?.ignitionOn, fuelPercent: last ? Math.min(100, Math.round((last.fuelLitres / Math.max(1, v.tankCapacityL)) * 100)) : undefined,
      };
      return strip(item, ['purchasePrice'], amounts(u));
    });
}

function overview(db: MockDatabase, u: User, v: Vehicle, r: Range): VehicleOverviewTab {
  const logs = vehicleLogs(db, v.id, r);
  const worked = new Set(logs.map(l => istDate(l.startTime))).size;
  const lastDay = r.to < istDate(nowISO()) ? r.to : istDate(nowISO());
  const span = Math.max(0, dayjs(lastDay).diff(dayjs(r.from), 'day') + 1);
  const cfg = db.collection('config').get('app');
  const svc = db.collection('serviceRecords').where(s => s.vehicleId === v.id && s.engineHours !== undefined).sort((a, b) => b.date.localeCompare(a.date))[0];
  const used = svc ? db.collection('dailySummaries').where(x => x.vehicleId === v.id && x.date > svc.date).reduce((s, x) => s + x.engineHours, 0) : 0;
  const kpis: VehicleOverviewTab['kpis'] = {
    daysWorked: worked, actualHours: r1(logs.reduce((s, l) => s + (l.actualHours ?? 0), 0)), overtimeHours: r1(logs.reduce((s, l) => s + (l.overtimeHours ?? 0), 0)), daysNoWork: Math.max(0, span - worked),
  };
  if (amounts(u)) {
    Object.assign(kpis, (({ income, expense, profit, isLoss }) => ({ income, expense, profit, isLoss }))(vehicleMonthPnL(db, v.id, r.from.slice(0, 7))));
  }
  const a = v.currentAssignment;
  return {
    from: r.from, to: r.to, kpis,
    expiring: db.collection('vehicleDocs').where(d => d.vehicleId === v.id).map(d => ({ type: d.type, expiryDate: d.expiryDate, daysLeft: daysBetween(nowISO(), d.expiryDate) })).filter(d => d.daysLeft <= 60).sort((x, y) => x.daysLeft - y.daysLeft),
    nextService: svc && cfg ? { dueAtHours: (svc.engineHours ?? 0) + cfg.serviceIntervalHours, currentHours: r1((svc.engineHours ?? 0) + used), remainingHours: r1(cfg.serviceIntervalHours - used) } : null,
    present: {
      siteName: db.collection('sites').get(a?.siteId ?? '')?.name, customerName: db.collection('customers').get(a?.customerId ?? '')?.name, since: a?.startDate,
      operatorName: personName(db, a?.operatorId), operatorPhone: db.collection('users').get(a?.operatorId ?? '')?.phone,
    },
  };
}

function sitesTab(db: MockDatabase, u: User, v: Vehicle, r: Range, q: Record<string, unknown>): VehicleSitesTab {
  const logs = vehicleLogs(db, v.id, r).filter(l => inScope(u.scope.siteIds, l.siteId));
  const bySite = new Map<string, WorkLog[]>();
  logs.forEach(l => bySite.set(l.siteId, [...(bySite.get(l.siteId) ?? []), l]));
  const allowed = amounts(u);
  let rows: VehicleSiteRow[] = Array.from(bySite.entries()).map(([siteId, ls]) => {
    const site = db.collection('sites').get(siteId);
    const wo = db.collection('workOrders').where(w => w.siteId === siteId && w.vehicleId === v.id)[0];
    const times = ls.map(l => l.startTime).sort();
    const assignments = db.collection('assignments').where(a => a.vehicleId === v.id && a.siteId === siteId && a.date >= r.from && istDate(a.date) <= r.to);
    const row: VehicleSiteRow = {
      siteId, siteName: site?.name ?? '', customerId: site?.customerId ?? '', customerName: db.collection('customers').get(site?.customerId ?? '')?.name ?? '', workOrderNo: wo?.number,
      from: times[0], to: times[times.length - 1], daysWorked: new Set(ls.map(l => istDate(l.startTime))).size,
      allocatedHours: r1(assignments.reduce((s, a) => s + diffHours(a.allocatedStart, a.allocatedEnd), 0)), actualHours: r1(ls.reduce((s, l) => s + (l.actualHours ?? 0), 0)),
      overtimeHours: r1(ls.reduce((s, l) => s + (l.overtimeHours ?? 0), 0)), operatorName: personName(db, ls[0].employeeId),
      ...billTotals(siteBills(db, siteId, site?.customerId)),
    };
    return strip(row, ['billed', 'received', 'pending'], allowed);
  });
  rows = rows.filter(x => (!q.customerId || x.customerId === q.customerId) && (!q.siteId || x.siteId === q.siteId)).sort((a, b) => b.to.localeCompare(a.to));
  const pageSize = 20;
  const page = Math.max(1, Number(q.page ?? 1));
  return {
    total: rows.length, page, pageSize, rows: rows.slice((page - 1) * pageSize, page * pageSize),
    customers: Array.from(new Map(rows.map(x => [x.customerId, x.customerName])).entries()).map(([id, name]) => ({ id, name })),
    sites: rows.map(x => ({ id: x.siteId, name: x.siteName })),
  };
}

function serviceTab(db: MockDatabase, u: User, v: Vehicle): VehicleServiceTab {
  const a = amounts(u);
  return {
    service: db.collection('serviceRecords').where(s => s.vehicleId === v.id).sort((x, y) => y.date.localeCompare(x.date)).map(s => strip(s, ['amount'], a)),
    documents: db.collection('vehicleDocs').where(d => d.vehicleId === v.id).map(d => strip({ ...d, daysLeft: daysBetween(nowISO(), d.expiryDate) }, ['amount'], a)),
    loans: db.collection('loans').where(l => l.vehicleId === v.id).map(loan => ({
      loan: strip(loan, ['principal'], a), emis: db.collection('emis').where(e => e.loanId === loan.id).map(e => strip(({ ...e } as Record<string, unknown>), ['amount', 'principal', 'interest'], a) as never),
    })),
  };
}

function expensesTab(db: MockDatabase, u: User, v: Vehicle): VehicleExpensesTab {
  const rows = db.collection('ledger').where(l => l.vehicleId === v.id && l.kind === 'EXPENSE' && l.category !== 'YEARLY').sort((x, y) => y.date.localeCompare(x.date));
  const months = new Map<string, typeof rows>();
  rows.forEach(l => months.set(istDate(l.date).slice(0, 7), [...(months.get(istDate(l.date).slice(0, 7)) ?? []), l]));
  const a = amounts(u);
  return {
    months: Array.from(months.entries()).map(([month, items]) => strip({
      month, total: items.reduce((s, l) => s + l.debit, 0),
      items: items.map(l => strip({ id: l.id, date: l.date, category: l.category ?? 'OTHER', description: l.description, amount: l.debit }, ['amount'], a)),
    }, ['total'], a)),
  };
}

function trackingTab(db: MockDatabase, v: Vehicle): VehicleTrackingTab {
  const last = db.collection('readings').where(r => r.vehicleId === v.id && r.ts <= simNow()).sort((a, b) => b.ts.localeCompare(a.ts))[0];
  return {
    last: last ? { at: last.ts, lat: last.lat, lng: last.lng, engineOn: last.ignitionOn, fuelPercent: Math.min(100, Math.round((last.fuelLitres / Math.max(1, v.tankCapacityL)) * 100)) } : null,
    eways: db.collection('movements').where(m => m.vehicleId === v.id && !!m.ewayBillNo).map(m => ({ id: m.id, ewayBillNo: m.ewayBillNo as string, validUntil: m.ewayValidUntil, fromPlace: m.fromPlace, toPlace: m.toPlace, arrived: !!m.arrival })),
    alerts: db.collection('alerts').where(a => a.vehicleId === v.id).sort((a, b) => b.at.localeCompare(a.at)).map(a => ({ id: a.id, type: a.type, at: a.at, status: a.status, reason: a.reason, remark: a.remark })),
  };
}

const getVehicle = (db: MockDatabase, u: User, id: string): Vehicle => {
  const v = db.collection('vehicles').get(id);
  if (!v) {
    throw errors.notFound('vehicle');
  }
  if (!inScope(u.scope.vehicleIds, v.id)) {
    throw errors.forbidden();
  }
  return v;
};

function customerSiteNodes(db: MockDatabase, u: User, customerId: string): CustomerSiteNode[] {
  const a = amounts(u);
  return db.collection('sites').where(s => s.customerId === customerId && inScope(u.scope.siteIds, s.id)).map(s => {
    const logs = db.collection('workLogs').where(l => l.siteId === s.id);
    const bills = siteBills(db, s.id, customerId);
    const tot = billTotals(bills);
    const totalHours = logs.reduce((x, l) => x + (l.actualHours ?? 0), 0) || 1;
    const byVeh = new Map<string, WorkLog[]>();
    logs.forEach(l => byVeh.set(l.vehicleId, [...(byVeh.get(l.vehicleId) ?? []), l]));
    const vehicles: CustomerSiteVehicle[] = Array.from(byVeh.entries()).map(([vid, ls]) => {
      const v = db.collection('vehicles').get(vid);
      const wo = db.collection('workOrders').where(w => w.siteId === s.id && w.vehicleId === vid)[0];
      const times = ls.map(l => l.startTime).sort();
      const hours = ls.reduce((x, l) => x + (l.actualHours ?? 0), 0);
      return strip({
        vehicleId: vid, name: v?.name ?? vid, type: v?.type ?? '', from: times[0], to: times[times.length - 1], days: new Set(ls.map(l => istDate(l.startTime))).size,
        actualHours: r1(hours), overtimeHours: r1(ls.reduce((x, l) => x + (l.overtimeHours ?? 0), 0)), operatorName: personName(db, ls[0].employeeId),
        rateType: wo?.rateType, rate: wo?.rate, billed: Math.round((tot.billed * hours) / totalHours),
      }, ['rate', 'billed'], a);
    });
    return {
      siteId: s.id, name: s.name, status: s.status, vehicles, totals: a ? tot : undefined,
      gadar: db.collection('gadarErections').where(g => g.siteId === s.id).sort((x, y) => y.date.localeCompare(x.date)).map(g => ({ id: g.id, date: g.date, count: g.gadarCount, days: g.totalDays, tons: g.totalTons })),
    };
  });
}

export const historyRoutes: Route[] = [
  {
    method: 'GET', path: '/vehicles', permissions: [P.VEHICLE_HISTORY, P.VEHICLE_WORK, P.TRACKING_VIEW, P.INV_DIESEL, P.WORKLOG_VIEW],
    handler: ({ db, me, query }) => vehicleSearch(db, me(), query),
  },
  {
    // ?tab=overview|sites|lifts|service|expenses|tracking (no tab: legacy combined payload). Finance tab: /finance/vehicle-pnl/:id.
    method: 'GET', path: '/vehicles/:id/history', permissions: [P.VEHICLE_HISTORY, P.VEHICLE_WORK],
    handler: ({ db, me, params, query }) => {
      const u = me();
      const v = getVehicle(db, u, params.id);
      const r = rangeOf(query, nowISO());
      if (workOnly(u) && query.tab && query.tab !== 'overview' && query.tab !== 'sites' && query.tab !== 'lifts') {
        throw errors.forbidden();
      }
      switch (query.tab) {
        case 'overview': return workOnly(u) ? { ...overview(db, u, v, r), expiring: [], nextService: null } : overview(db, u, v, r);
        case 'sites': return sitesTab(db, u, v, query.from || query.month ? r : { from: '2000-01-01', to: '2100-01-01' }, query);
        case 'lifts': return liftsTab(db, v.id, query.from || query.month ? r : { from: '2000-01-01', to: '2100-01-01' });
        case 'service': return serviceTab(db, u, v);
        case 'expenses': return expensesTab(db, u, v);
        case 'tracking': return trackingTab(db, v);
        default: break;
      }
      const sites = sitesTab(db, u, v, { from: '2000-01-01', to: '2100-01-01' }, {}).rows;
      if (workOnly(u)) {
        return {
          vehicle: strip(v, ['purchasePrice'], false), currentSite: db.collection('sites').get(v.currentAssignment?.siteId ?? '') ?? null,
          currentCustomer: db.collection('customers').get(v.currentAssignment?.customerId ?? '') ?? null, operator: personName(db, v.currentAssignment?.operatorId) ?? null,
          pastSites: sites.map(x => ({ siteId: x.siteId, siteName: x.siteName, from: x.from, to: x.to, hours: x.actualHours, photos: 0 })),
          service: [], documents: [], tracking: null, alerts: [], today: nowISO().slice(0, 10),
        };
      }
      const sum = db.collection('dailySummaries').where(s => s.vehicleId === v.id).sort((a, b) => b.date.localeCompare(a.date))[0];
      const last = trackingTab(db, v).last;
      const out: Record<string, unknown> = {
        vehicle: strip(v, ['purchasePrice'], amounts(u)),
        currentSite: db.collection('sites').get(v.currentAssignment?.siteId ?? '') ?? null, currentCustomer: db.collection('customers').get(v.currentAssignment?.customerId ?? '') ?? null,
        operator: personName(db, v.currentAssignment?.operatorId) ?? null,
        pastSites: sites.map(s => ({ siteId: s.siteId, siteName: s.siteName, from: s.from, to: s.to, hours: s.actualHours, photos: 0 })),
        service: serviceTab(db, u, v).service, documents: serviceTab(db, u, v).documents,
        tracking: last ? { lastReadingAt: last.at, lat: last.lat, lng: last.lng, engineOn: last.engineOn, fuelLevel: last.fuelPercent, summary: sum ?? null } : null,
        alerts: db.collection('alerts').where(a => a.vehicleId === v.id).sort((a, b) => b.at.localeCompare(a.at)).map(a => ({ id: a.id, type: a.type, at: a.at, status: a.status, reason: a.reason, remark: a.remark })),
        today: nowISO().slice(0, 10),
      };
      if (amounts(u)) {
        out.finance = { month: nowISO().slice(0, 7), purchasePrice: v.purchasePrice, ...vehicleMonthPnL(db, v.id, nowISO().slice(0, 7)) };
      }
      return out;
    },
  },
  {
    // Day-wise work logs of a vehicle at one site (start/end photos).
    method: 'GET', path: '/vehicles/:id/sites/:siteId/logs', permissions: [P.VEHICLE_HISTORY, P.VEHICLE_WORK],
    handler: ({ db, me, params }): SiteWorkLogRow[] => {
      const u = me();
      getVehicle(db, u, params.id);
      if (!inScope(u.scope.siteIds, params.siteId)) {
        throw errors.forbidden();
      }
      return vehicleLogs(db, params.id, { from: '2000-01-01', to: '2100-01-01' }, params.siteId).sort((a, b) => b.startTime.localeCompare(a.startTime))
        .map(l => ({ id: l.id, date: l.startTime, start: l.startTime, end: l.endTime, actualHours: l.actualHours, overtimeHours: l.overtimeHours, startPhoto: l.startPhoto, endPhoto: l.endPhoto, remark: l.remark, outsideSite: l.outsideSite }));
    },
  },
  {
    method: 'GET', path: '/customers', permissions: [P.CUSTOMER_HISTORY],
    handler: ({ db, me, query }): CustomerSearchItem[] => {
      const u = me();
      const q = String(query.search ?? '').trim().toLowerCase();
      const a = amounts(u);
      return db.collection('customers').where(c =>
        !q || c.name.toLowerCase().includes(q) || c.gstin.toLowerCase().includes(q) || c.phone.includes(q)
        || db.collection('sites').count(s => s.customerId === c.id && s.name.toLowerCase().includes(q)) > 0)
        .map(c => {
          const open = db.collection('bills').where(b => b.customerId === c.id && b.status === 'OPEN');
          const item: CustomerSearchItem = {
            ...c, runningSites: db.collection('sites').count(s => s.customerId === c.id && s.status === 'RUNNING'),
            overdue: open.some(b => daysBetween(b.dueDate, nowISO()) > 0 && billBalance(b).totalPending > 0), lastCallRemark: callsOf(db, c.id)[0]?.remark ?? null,
            totalPending: open.reduce((s, b) => s + billBalance(b).totalPending, 0),
          };
          return strip(item, ['totalPending'], a);
        });
    },
  },
  {
    // ?tab=summary|sites|vehicles|bills|calls (no tab: legacy payload).
    method: 'GET', path: '/customers/:id/history', permissions: [P.CUSTOMER_HISTORY],
    handler: ({ db, me, params, query }) => {
      const u = me();
      const c = db.collection('customers').get(params.id);
      if (!c) {
        throw errors.notFound('customer');
      }
      const a = amounts(u);
      const nodes = () => customerSiteNodes(db, u, c.id);
      switch (query.tab) {
        case 'summary': {
          const bills = db.collection('bills').where(b => b.customerId === c.id);
          const out: CustomerSummaryTab = { customer: c, sitesRunning: db.collection('sites').count(s => s.customerId === c.id && s.status === 'RUNNING' && inScope(u.scope.siteIds, s.id)) };
          if (a) {
            out.totals = {
              billed: bills.reduce((s, b) => s + b.total, 0), received: bills.reduce((s, b) => s + b.received, 0), retention: bills.reduce((s, b) => s + billBalance(b).retention, 0),
              tds: bills.reduce((s, b) => s + b.tds, 0), pending: bills.reduce((s, b) => s + billBalance(b).totalPending, 0),
            };
          }
          return out;
        }
        case 'sites': return { running: nodes().filter(s => s.status === 'RUNNING'), completed: nodes().filter(s => s.status !== 'RUNNING') } satisfies CustomerSitesTab;
        case 'vehicles': return { rows: nodes().flatMap(s => s.vehicles.map(v => ({ ...v, siteName: s.name }))) } satisfies CustomerVehiclesTab;
        case 'bills': {
          const sites = db.collection('sites').where(s => s.customerId === c.id && inScope(u.scope.siteIds, s.id));
          const name = (id: string) => sites.find(s => s.id === id)?.name ?? '';
          const rows: CustomerBillsTab['rows'] = [
            ...db.collection('workOrders').where(w => w.customerId === c.id && inScope(u.scope.siteIds, w.siteId)).map(w => ({ id: w.id, kind: 'WORK_ORDER' as const, number: w.number, date: w.periodFrom, siteName: name(w.siteId), status: 'ACTIVE' })),
            ...db.collection('bills').where(b => b.customerId === c.id && inScope(u.scope.siteIds, b.siteId)).map(b => strip({ id: b.id, kind: 'BILL' as const, number: b.number, date: b.date, siteName: name(b.siteId), status: b.status, amount: b.total }, ['amount'], a)),
          ].sort((x, y) => y.date.localeCompare(x.date));
          return { rows, perSite: sites.map(s => strip({ siteId: s.id, siteName: s.name, billed: billTotals(siteBills(db, s.id, c.id)).billed, pending: billTotals(siteBills(db, s.id, c.id)).pending }, ['billed', 'pending'], a)) } satisfies CustomerBillsTab;
        }
        case 'calls': {
          const calls = callsOf(db, c.id);
          const missed = missedPromise(db, calls, c.id, nowISO());
          return { calls: calls.map(x => ({ ...x, byName: personName(db, x.byUserId) ?? '', missed: missed?.id === x.id })) } satisfies CustomerCallsTab;
        }
        default: break;
      }
      const calls = callsOf(db, c.id);
      const out: Record<string, unknown> = {
        customer: c, sites: db.collection('sites').where(s => s.customerId === c.id && inScope(u.scope.siteIds, s.id)).map(s => ({ ...s, vehicles: [] })), calls: calls.slice(0, 20), lastCallRemark: calls[0]?.remark ?? null,
      };
      if (a) {
        const bills = db.collection('bills').where(b => b.customerId === c.id);
        out.pendingAmount = bills.reduce((s, b) => s + billBalance(b).totalPending, 0);
        out.bills = bills.map(b => ({ ...b, balance: billBalance(b) }));
      }
      return out;
    },
  },
];
