import dayjs from 'dayjs';
import { errors } from '@/core/api/errors';
import { P } from '@/core/permissions';
import { istDate, nowISO } from '@/core/utils/date';
import { billBalance, closingBalance, deltaPct, sideOf, withRunningBalance } from '@/domain/rules';
import { LedgerEntry, LedgerKind } from '@/domain/models';
import { MockDatabase } from '../db';
import { companyRangePnL, monthRange, Range, rangeOf, shiftRange, vehicleRangePnL } from './pnl';
import { Route } from './types';

export { vehicleRangePnL, monthRange } from './pnl';

/** Month P&L for one vehicle (kept for the history handler). */
export const vehicleMonthPnL = (db: MockDatabase, vehicleId: string, month: string) => vehicleRangePnL(db, vehicleId, monthRange(month));

const needAmounts = (perms: string[]) => {
  if (!perms.includes(P.FINANCE_AMOUNTS)) {
    throw errors.forbidden();
  }
};

const CATEGORY_NAME: Record<string, string> = {
  DIESEL: 'Diesel', SALARY: 'Operator salary', SERVICE: 'Service & spares', TOLL: 'Toll & transport', FOOD: 'Site food / allowance', OFFICE_SALARY: 'Office salary', OFFICE_RENT: 'Office rent', OFFICE_OTHER: 'Office other',
};

export interface LedgerInfo { id: string; kind: LedgerKind; name: string; balance: number; side: 'Dr' | 'Cr' | ''; count: number }
const parse = (id: string) => {
  const [kind, partyId, category] = id.split(':');
  return { kind: kind as LedgerKind, partyId, category };
};
const entriesOf = (db: MockDatabase, id: string): LedgerEntry[] => {
  const { kind, partyId, category } = parse(id);
  return db.collection('ledger').where(l => l.kind === kind && l.partyId === partyId && (!category || l.category === category))
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
};

/** Every ledger (account) that has entries: customers, vendors, income/expense heads, loans, bank, cash, taxes. */
export function ledgerCatalog(db: MockDatabase): LedgerInfo[] {
  const all = db.collection('ledger').all();
  const keys = new Map<string, string>();
  const vname = (id: string) => db.collection('vehicles').get(id)?.name ?? id;
  all.forEach(l => {
    const put = (id: string, name: string) => keys.set(id, name);
    switch (l.kind) {
      case 'CUSTOMER': put(`CUSTOMER:${l.partyId}`, db.collection('customers').get(l.partyId)?.name ?? l.partyId); break;
      case 'VENDOR': put(`VENDOR:${l.partyId}`, db.collection('vendors').get(l.partyId)?.name ?? l.partyId); break;
      case 'INCOME': put(`INCOME:${l.partyId}`, l.vehicleId ? `${vname(l.vehicleId)} – Income` : l.partyId === 'product' ? 'Product sales' : 'Vehicle sale'); break;
      case 'EXPENSE':
        if (l.vehicleId) {
          put(`EXPENSE:${l.partyId}`, `${vname(l.vehicleId)} – All expenses`);
          if (l.category && l.category !== 'YEARLY' && l.category !== 'EMI_INTEREST') {
            put(`EXPENSE:${l.partyId}:${l.category}`, `${vname(l.vehicleId)} – ${CATEGORY_NAME[l.category] ?? l.category}`);
          }
        } else if (l.partyId === 'office' && l.category) {
          put(`EXPENSE:office:${l.category}`, CATEGORY_NAME[l.category] ?? l.category);
        } else {
          put(`EXPENSE:${l.partyId}`, l.partyId === 'product' ? 'Product cost' : 'Vehicle sale – book value');
        }
        break;
      case 'LOAN': put(`LOAN:${l.partyId}`, `${l.vehicleId ? vname(l.vehicleId) : ''} – Loan`.trim()); break;
      case 'BANK': put(`BANK:${l.partyId}`, 'Bank – main account'); break;
      case 'CASH': put(`CASH:${l.partyId}`, 'Cash in hand'); break;
      case 'GST': put(`GST:${l.partyId}`, 'GST output / input'); break;
      case 'TDS': put(`TDS:${l.partyId}`, 'TDS receivable'); break;
      case 'RETENTION': put(`RETENTION:${l.partyId}`, `Retention – ${db.collection('customers').get(l.partyId)?.name ?? l.partyId}`); break;
      default: break;
    }
  });
  return Array.from(keys.entries()).map(([id, name]) => {
    const rows = entriesOf(db, id);
    const bal = closingBalance(rows);
    return { id, kind: parse(id).kind, name, balance: Math.abs(bal), side: sideOf(bal), count: rows.length };
  }).sort((a, b) => a.name.localeCompare(b.name));
}

/** Profit of each vehicle shared over sites by work-log hours in the range (fallback: current site). */
function siteProfit(db: MockDatabase, r: Range) {
  const out = new Map<string, number>();
  db.collection('vehicles').all().forEach(v => {
    const p = vehicleRangePnL(db, v.id, r).profit;
    if (!p) {
      return;
    }
    const hours = new Map<string, number>();
    db.collection('workLogs').where(l => l.vehicleId === v.id && istDate(l.startTime) >= r.from && istDate(l.startTime) <= r.to).forEach(l => hours.set(l.siteId, (hours.get(l.siteId) ?? 0) + (l.actualHours ?? 0)));
    const total = Array.from(hours.values()).reduce((s, x) => s + x, 0);
    if (total === 0) {
      const sid = v.currentAssignment?.siteId;
      if (sid) {
        out.set(sid, (out.get(sid) ?? 0) + p);
      }
      return;
    }
    hours.forEach((h, sid) => out.set(sid, (out.get(sid) ?? 0) + Math.round((p * h) / total)));
  });
  return out;
}

export const financeRoutes: Route[] = [
  {
    method: 'GET', path: '/finance/summary', permissions: [P.FINANCE_VIEW],
    handler: ({ db, me, query }) => {
      needAmounts(me().permissions);
      const r = rangeOf(query, nowISO());
      const cur = companyRangePnL(db, r);
      const cmp = (x: Range) => {
        const p = companyRangePnL(db, x);
        return { from: x.from, to: x.to, income: p.income, expense: p.expense, profit: p.profit, deltaPct: deltaPct(cur.profit, p.profit) };
      };
      const pending = db.collection('bills').where(b => b.status === 'OPEN').reduce((s, b) => s + billBalance(b).totalPending, 0);
      const { perVehicle, ...rest } = cur;
      void perVehicle;
      return { month: r.from.slice(0, 7), from: r.from, to: r.to, ...rest, pendingReceivable: pending, compare: { prevMonth: cmp(shiftRange(r, 1, 'month')), lastYear: cmp(shiftRange(r, 1, 'year')) } };
    },
  },
  {
    method: 'GET', path: '/finance/vehicle-pnl', permissions: [P.FINANCE_VIEW],
    handler: ({ db, me, query }) => {
      needAmounts(me().permissions);
      const r = rangeOf(query, nowISO());
      const all = query.all === '1' || query.all === 'true';
      return db.collection('vehicles').all().filter(v => all ? v.status !== 'SOLD' : true)
        .map(v => ({ vehicleId: v.id, vehicleName: v.name, month: r.from.slice(0, 7), ...(({ incomeRows: _i, expenseRows: _e, ...p }) => p)(vehicleRangePnL(db, v.id, r)) }))
        .filter(x => all || x.income || x.expense);
    },
  },
  {
    method: 'GET', path: '/finance/site-pnl', permissions: [P.FINANCE_VIEW],
    handler: ({ db, me, query }) => {
      needAmounts(me().permissions);
      return Array.from(siteProfit(db, rangeOf(query, nowISO())).entries()).map(([siteId, profit]) => {
        const s = db.collection('sites').get(siteId);
        return { siteId, siteName: s?.name ?? siteId, customerName: db.collection('customers').get(s?.customerId ?? '')?.name ?? '', profit, isLoss: profit < 0 };
      }).sort((a, b) => b.profit - a.profit);
    },
  },
  {
    method: 'GET', path: '/finance/customer-pnl', permissions: [P.FINANCE_VIEW],
    handler: ({ db, me, query }) => {
      needAmounts(me().permissions);
      const byCust = new Map<string, number>();
      siteProfit(db, rangeOf(query, nowISO())).forEach((p, sid) => {
        const c = db.collection('sites').get(sid)?.customerId;
        if (c) {
          byCust.set(c, (byCust.get(c) ?? 0) + p);
        }
      });
      return Array.from(byCust.entries()).map(([customerId, profit]) => ({ customerId, customerName: db.collection('customers').get(customerId)?.name ?? customerId, profit, isLoss: profit < 0 }))
        .sort((a, b) => b.profit - a.profit);
    },
  },
  {
    method: 'GET', path: '/finance/vehicle-pnl/:id', permissions: [P.FINANCE_VIEW, P.VEHICLE_HISTORY],
    handler: ({ db, me, params, query }) => {
      needAmounts(me().permissions);
      const r = rangeOf(query, nowISO());
      const months = Array.from({ length: 6 }, (_, i) => dayjs(`${r.from.slice(0, 7)}-01`).subtract(5 - i, 'month').format('YYYY-MM'));
      return { ...vehicleRangePnL(db, params.id, r), from: r.from, to: r.to, months: months.map(m => ({ month: m, ...(({ incomeRows: _i, expenseRows: _e, ...p }) => p)(vehicleRangePnL(db, params.id, monthRange(m))) })) };
    },
  },
  {
    method: 'GET', path: '/ledgers', permissions: [P.FINANCE_VIEW, P.CUSTOMER_HISTORY],
    handler: ({ db, me, query }) => {
      needAmounts(me().permissions);
      return ledgerCatalog(db).filter(l => !query.type || l.kind === query.type);
    },
  },
  {
    method: 'GET', path: '/ledgers/:id/entries', permissions: [P.FINANCE_VIEW, P.CUSTOMER_HISTORY],
    handler: ({ db, me, params, query }) => {
      needAmounts(me().permissions);
      const info = ledgerCatalog(db).find(l => l.id === params.id);
      if (!info) {
        throw errors.notFound('ledger');
      }
      const all = entriesOf(db, params.id);
      const from = typeof query.from === 'string' ? query.from.slice(0, 10) : undefined;
      const to = typeof query.to === 'string' ? query.to.slice(0, 10) : undefined;
      const before = from ? all.filter(l => istDate(l.date) < from) : [];
      const inside = all.filter(l => (!from || istDate(l.date) >= from) && (!to || istDate(l.date) <= to));
      const opening = closingBalance(before);
      const rows = withRunningBalance(inside, opening).map((l, i) => ({ ...l, voucherNo: l.voucherNo ?? `V-${l.id.toUpperCase()}-${i + 1}` }));
      return {
        ledger: { id: info.id, kind: info.kind, name: info.name }, opening, closing: closingBalance(inside, opening), rows,
        totals: { debit: inside.reduce((s, l) => s + l.debit, 0), credit: inside.reduce((s, l) => s + l.credit, 0) },
      };
    },
  },
  {
    // Legacy: raw party ledger with running balance (kept for the repository layer).
    method: 'GET', path: '/ledgers/:partyId', permissions: [P.FINANCE_VIEW, P.CUSTOMER_HISTORY],
    handler: ({ db, me, params }) => {
      needAmounts(me().permissions);
      return withRunningBalance(db.collection('ledger').where(l => l.partyId === params.partyId).sort((a, b) => a.date.localeCompare(b.date)));
    },
  },
];
