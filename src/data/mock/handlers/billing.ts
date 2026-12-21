import dayjs from 'dayjs';
import { errors } from '@/core/api/errors';
import { P } from '@/core/permissions';
import { daysBetween, istDate, nowISO } from '@/core/utils/date';
import { formatINR } from '@/core/utils/money';
import { billBalance, isDueSoon, isTaxReminderActive, overdueDays, taxReminderWindow } from '@/domain/rules';
import { CallResult, FollowUpCall } from '@/domain/models';
import { MockDatabase } from '../db';
import { Route } from './types';
import { num, str } from './util';

const RESULTS: CallResult[] = ['PROMISED', 'NO_ANSWER', 'DISPUTE', 'PAID', 'CALL_LATER'];

/** Overdue open bills of a customer and their three-way balance. */
function position(db: MockDatabase, customerId: string, today: string) {
  const open = db.collection('bills').where(b => b.customerId === customerId && b.status === 'OPEN' && daysBetween(b.dueDate, today) >= 0);
  const sum = (f: (b: ReturnType<typeof billBalance>) => number) => open.reduce((s, b) => s + f(billBalance(b)), 0);
  return { open, dueNow: sum(b => b.dueNow), retention: sum(b => b.retention), tds: sum(b => b.tds), totalPending: sum(b => b.totalPending) };
}

/** A PROMISED call whose date passed with receipts since the call (on that bill) below the promised amount = missed promise. */
export function missedPromise(db: MockDatabase, calls: FollowUpCall[], customerId: string, today: string): FollowUpCall | undefined {
  return calls.find(p => {
    if (p.result !== 'PROMISED' || !p.promisedDate || daysBetween(p.promisedDate, today) <= 0) {
      return false;
    }
    const paid = db.collection('receipts').where(r => r.customerId === customerId && (!p.billId || r.billId === p.billId) && r.date >= p.calledAt).reduce((x, r) => x + r.amount, 0);
    return paid < (p.promisedAmount ?? 1);
  });
}

export const callsOf = (db: MockDatabase, customerId: string) =>
  db.collection('calls').where(x => x.customerId === customerId).sort((a, b) => b.calledAt.localeCompare(a.calledAt));

export const billingRoutes: Route[] = [
  {
    // Daily call list: every customer that still has a pending balance on an overdue bill.
    // Part payment does NOT remove a customer; only balance = 0 does.
    method: 'GET', path: '/followups/call-list', permissions: [P.CALL_VIEW, P.FINANCE_VIEW],
    handler: ({ db, query }) => {
      const today = typeof query.date === 'string' ? query.date : nowISO();
      const todayIst = istDate(today);
      const out = db.collection('customers').all().flatMap(c => {
        const pos = position(db, c.id, today);
        if (!pos.open.length || pos.totalPending <= 0) {
          return [];
        }
        const calls = callsOf(db, c.id);
        const last = calls[0];
        const promise = calls.find(x => x.result === 'PROMISED');
        const missed = missedPromise(db, calls, c.id, today);
        const site = db.collection('sites').get(pos.open[0].siteId);
        return [{
          customerId: c.id, customerName: c.name, phone: c.phone, contactPerson: c.contactPerson, siteName: site?.name ?? '',
          balance: pos.totalPending, dueNow: pos.dueNow, retention: pos.retention, tds: pos.tds, totalPending: pos.totalPending,
          overdueDays: Math.max(...pos.open.map(b => overdueDays(b, today))), billCount: pos.open.length,
          lastRemark: last?.remark, lastResult: last?.result, lastCallAt: last?.calledAt,
          promisedDate: promise?.promisedDate, promisedAmount: promise?.promisedAmount, promiseMissed: !!missed,
          callbackAt: calls.find(x => x.callbackAt)?.callbackAt,
          calledToday: calls.some(x => istDate(x.calledAt) === todayIst),
          saidPaid: last?.result === 'PAID',
        }];
      });
      return out.sort((a, b) => b.overdueDays - a.overdueDays);
    },
  },
  {
    method: 'GET', path: '/customers/:id/bills', permissions: [P.CALL_VIEW, P.CUSTOMER_HISTORY],
    handler: ({ db, params }) => {
      if (!db.collection('customers').get(params.id)) {
        throw errors.notFound('customer');
      }
      return db.collection('bills').where(b => b.customerId === params.id).sort((a, b) => b.date.localeCompare(a.date))
        .map(b => ({ ...b, balance: billBalance(b), overdueDays: overdueDays(b, nowISO()), receipts: db.collection('receipts').where(r => r.billId === b.id) }));
    },
  },
  {
    // Everything the follow-up detail screen needs in one call.
    method: 'GET', path: '/customers/:id/followup', permissions: [P.CALL_VIEW],
    handler: ({ db, params }) => {
      const c = db.collection('customers').get(params.id);
      if (!c) {
        throw errors.notFound('customer');
      }
      const now = nowISO();
      const pos = position(db, c.id, now);
      const allBills = db.collection('bills').where(b => b.customerId === c.id).sort((a, b) => b.date.localeCompare(a.date));
      const calls = callsOf(db, c.id);
      const missed = missedPromise(db, calls, c.id, now);
      const sites = db.collection('sites').where(s => s.customerId === c.id).map(s => {
        const bs = allBills.filter(b => b.siteId === s.id);
        return { siteId: s.id, siteName: s.name, billed: bs.reduce((x, b) => x + b.total, 0), received: bs.reduce((x, b) => x + b.received, 0), pending: bs.reduce((x, b) => x + billBalance(b).totalPending, 0) };
      });
      return {
        customer: c,
        balance: { dueNow: pos.dueNow, retention: pos.retention, tds: pos.tds, totalPending: pos.totalPending },
        bills: allBills.filter(b => billBalance(b).totalPending > 0).map(b => ({
          ...b, siteName: db.collection('sites').get(b.siteId)?.name ?? '', balance: billBalance(b), overdueDays: overdueDays(b, now), partPaid: b.received > 0 && b.status === 'OPEN',
        })),
        calls: calls.map(x => ({ ...x, byName: db.collection('users').get(x.byUserId)?.name ?? '', missed: !!missed && missed.id === x.id })),
        sites,
        saidPaid: calls[0]?.result === 'PAID',
      };
    },
  },
  {
    method: 'POST', path: '/followups/calls', permissions: [P.CALL_LOG],
    handler: ({ db, me, body }) => {
      const customerId = str(body.customerId, 'customerId');
      if (!db.collection('customers').get(customerId)) {
        throw errors.notFound('customer');
      }
      const result = body.result as CallResult;
      if (!RESULTS.includes(result)) {
        throw errors.validation('validation.required', { field: 'result' });
      }
      const remark = str(body.remark, 'remark');
      const now = nowISO();
      let promisedAmount: number | undefined;
      let promisedDate: string | undefined;
      if (result === 'PROMISED') {
        promisedDate = str(body.promisedDate, 'promisedDate');
        if (istDate(promisedDate) < istDate(now)) {
          throw errors.validation('followup.err.datePast');
        }
        promisedAmount = num(body.promisedAmount, 'promisedAmount', 1);
        if (promisedAmount > position(db, customerId, now).totalPending) {
          throw errors.validation('followup.err.maxPending', { amount: formatINR(position(db, customerId, now).totalPending) });
        }
      }
      let callbackAt = typeof body.callbackAt === 'string' ? body.callbackAt : undefined;
      if ((result === 'CALL_LATER' || result === 'NO_ANSWER') && !callbackAt) {
        callbackAt = dayjs(now).add(1, 'day').hour(4).minute(30).second(0).millisecond(0).toISOString(); // tomorrow 10:00 IST
      }
      return db.collection('calls').insert({
        billId: typeof body.billId === 'string' && body.billId ? body.billId : undefined, customerId, calledAt: now, result, remark,
        promisedDate, promisedAmount, callbackAt, byUserId: me().id,
      });
    },
  },
  {
    // Call-backs not yet done: no later call to that customer exists.
    method: 'GET', path: '/followups/callbacks', permissions: [P.CALL_VIEW],
    handler: ({ db }) =>
      db.collection('calls').where(c => !!c.callbackAt)
        .filter(c => db.collection('calls').count(x => x.customerId === c.customerId && x.calledAt > c.calledAt) === 0)
        .map(c => {
          const pos = position(db, c.customerId, nowISO());
          return { ...c, customerName: db.collection('customers').get(c.customerId)?.name ?? '', phone: db.collection('customers').get(c.customerId)?.phone ?? '', pending: pos.totalPending };
        })
        .sort((a, b) => (a.callbackAt ?? '').localeCompare(b.callbackAt ?? '')),
  },
  {
    // Bill choices for the log-call form.
    method: 'GET', path: '/masters/customer-bills', permissions: [P.CALL_LOG],
    handler: ({ db, query }) =>
      db.collection('bills').where(b => b.customerId === query.customerId && b.status === 'OPEN')
        .map(b => ({ value: b.id, label: `${b.number} (${formatINR(billBalance(b).totalPending)})` })),
  },
  {
    // Due reminders: EMI, vehicle documents, vehicle tax window (day 30..40 of 45), e-way bill expiry.
    // With from/to: every item whose due date is inside the range (calendar); otherwise the "due soon" feed.
    method: 'GET', path: '/reminders/due', permissions: [P.REMINDER_VIEW],
    handler: ({ db, query }) => {
      const cfg = db.collection('config').get('app');
      const now = nowISO();
      const from = typeof query.from === 'string' ? query.from : undefined;
      const to = typeof query.to === 'string' ? query.to : undefined;
      const ranged = !!from && !!to;
      const inRange = (d: string) => istDate(d) >= istDate(from) && istDate(d) <= istDate(to);
      const veh = (id: string) => db.collection('vehicles').get(id)?.name ?? id;
      const items: Record<string, unknown>[] = [];
      const push = (kind: string, id: string, vehicleId: string | undefined, title: string, dueDate: string, extra: Record<string, unknown> = {}) =>
        items.push({ id, kind, vehicleId, vehicleName: vehicleId ? veh(vehicleId) : undefined, title, dueDate, daysLeft: daysBetween(now, dueDate), ...extra });
      if (!cfg) {
        return items;
      }
      db.collection('emis').all().forEach(e => {
        const wanted = ranged ? inRange(e.dueDate) : e.status !== 'PAID' && isDueSoon(e.dueDate, cfg.emiLeadDays, now);
        if (wanted) {
          const status = e.status === 'PAID' ? 'PAID' : daysBetween(now, e.dueDate) < 0 ? 'OVERDUE' : 'DUE';
          push('EMI', e.id, e.vehicleId, 'EMI', e.dueDate, { amount: e.amount, status });
        }
      });
      db.collection('vehicleDocs').all().forEach(d => {
        if (d.type === 'TAX') {
          const w = taxReminderWindow(d.issueDate, cfg.taxReminder);
          const active = isTaxReminderActive(d.issueDate, cfg.taxReminder, now);
          if (ranged ? inRange(w.dueOn) : active) {
            push('TAX', d.id, d.vehicleId, 'TAX', w.dueOn, { amount: d.amount, window: { from: w.from, to: w.to }, fileUri: d.fileUri, status: daysBetween(now, w.dueOn) < 0 ? 'OVERDUE' : 'DUE' });
          }
        } else if (ranged ? inRange(d.expiryDate) : isDueSoon(d.expiryDate, cfg.renewalLeadDays, now)) {
          push('DOC', d.id, d.vehicleId, d.type, d.expiryDate, { amount: d.amount, fileUri: d.fileUri, status: daysBetween(now, d.expiryDate) < 0 ? 'EXPIRED' : 'DUE' });
        }
      });
      db.collection('movements').where(m => !!m.ewayValidUntil && !m.arrival && (ranged ? inRange(m.ewayValidUntil as string) : isDueSoon(m.ewayValidUntil as string, 1, now)))
        .forEach(m => push('EWAY', m.id, m.vehicleId, 'EWAY', m.ewayValidUntil as string, { status: daysBetween(now, m.ewayValidUntil as string) < 0 ? 'EXPIRED' : 'DUE' }));
      return items.sort((a, b) => (a.daysLeft as number) - (b.daysLeft as number));
    },
  },
];
