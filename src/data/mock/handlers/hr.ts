import dayjs from 'dayjs';
import { errors } from '@/core/api/errors';
import { P } from '@/core/permissions';
import { istDate, nowISO } from '@/core/utils/date';
import { Expense, Photo } from '@/domain/models';
import { MockDatabase } from '../db';
import { Route } from './types';
import { inScope, num, str } from './util';

const monthOf = (q: { month?: unknown }): string | undefined => (typeof q.month === 'string' && /^\d{4}-\d{2}$/.test(q.month) ? q.month : undefined);
const inMonth = (date: string, month?: string): boolean => !month || istDate(date).slice(0, 7) === month;
const counted = (e: Expense): boolean => e.status !== 'REJECTED';

/** received - own spent - paid out for staff (rejected entries excluded) = in hand; month spent is compared with the configured limit. */
export function expenseBalance(db: MockDatabase, employeeId: string, month: string) {
  const given = db.collection('advances').where(a => a.employeeId === employeeId).reduce((s, a) => s + a.amount, 0);
  const mine = db.collection('expenses').where(e => e.employeeId === employeeId && counted(e));
  const spent = mine.reduce((s, e) => s + e.amount, 0);
  const userId = db.collection('users').where(u => u.employeeId === employeeId)[0]?.id;
  const staffGiven = userId ? db.collection('expenses').where(e => e.enteredBy === userId && e.employeeId !== employeeId && counted(e)).reduce((s, e) => s + e.amount, 0) : 0;
  const monthSpent = mine.filter(e => inMonth(e.date, month)).reduce((s, e) => s + e.amount, 0);
  const cfg = db.collection('config').get('app');
  const limit = cfg?.expense.monthlyLimitPaise ?? 0;
  return { given, spent, staffGiven, balance: given - spent - staffGiven, monthSpent, monthlyLimit: limit, mode: cfg?.expense.mode ?? 'LIMIT', overLimit: monthSpent > limit };
}

/** Shared by create + edit. Returns the clean field set or throws a validation / conflict error. */
export function validated(db: MockDatabase, body: Record<string, unknown>) {
  const date = str(body.date, 'date');
  const category = str(body.category, 'category');
  const amount = num(body.amount, 'amount', 1);
  const cfg = db.collection('config').get('app');
  const photo = body.billPhoto as Photo | undefined;
  const noBill = !cfg?.expense.billMandatory || (cfg.expense.noBillCategories.includes(category) && amount < cfg.expense.noBillBelowPaise);
  if (!photo?.uri && !noBill) {
    throw errors.validation('validation.photoRequired');
  }
  const remark = typeof body.remark === 'string' ? body.remark.trim() : '';
  // "Other" needs the person to say what it was (3-40 characters); other categories never store it.
  const other = typeof body.categoryOther === 'string' ? body.categoryOther.trim().replace(/\s+/g, ' ') : '';
  if (category === 'OTHER' && (other.length < 3 || other.length > 40)) {
    throw errors.validation('validation.otherRequired');
  }
  if (istDate(date) > istDate(nowISO())) {
    throw errors.validation('error.futureDate');
  }
  // Month close: entries of month M are locked once the close day of month M+1 has passed.
  const today = dayjs(istDate(nowISO()));
  const lockedBefore = today.date() > (cfg?.monthCloseDay ?? 15) ? today.startOf('month') : today.subtract(1, 'month').startOf('month');
  if (dayjs(istDate(date)).isBefore(lockedBefore)) {
    throw errors.conflict('error.periodClosed');
  }
  return {
    date, category, categoryOther: category === 'OTHER' ? other : undefined, amount, billPhoto: photo?.uri ? { ...photo, serverReceivedAt: nowISO() } : undefined, remark: remark || undefined,
    vehicleId: typeof body.vehicleId === 'string' && body.vehicleId ? body.vehicleId : undefined, siteId: typeof body.siteId === 'string' && body.siteId ? body.siteId : undefined,
  };
}

/** Own entry, still SUBMITTED, created today (IST) -> editable / deletable. */
function editable(db: MockDatabase, id: string, employeeId: string): Expense {
  const e = db.collection('expenses').get(id);
  if (!e) {
    throw errors.notFound('expense');
  }
  if (e.employeeId !== employeeId) {
    throw errors.forbidden();
  }
  if (e.status !== 'SUBMITTED' || istDate(e.createdAt) !== istDate(nowISO())) {
    throw errors.conflict('error.expenseLocked');
  }
  return e;
}

export const hrRoutes: Route[] = [
  {
    method: 'GET', path: '/me/expenses', permissions: [P.EXPENSE_VIEW],
    handler: ({ db, me, query }) => db.collection('expenses').where(e => e.employeeId === me().employeeId && inMonth(e.date, monthOf(query))).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
  },
  {
    method: 'POST', path: '/expenses', permissions: [P.EXPENSE_CREATE],
    handler: ({ db, me, body }) => db.collection('expenses').insert({ employeeId: me().employeeId, ...validated(db, body), status: 'SUBMITTED', createdAt: nowISO() }),
  },
  {
    method: 'PATCH', path: '/expenses/:id', permissions: [P.EXPENSE_CREATE],
    handler: ({ db, me, params, body }) => {
      editable(db, params.id, me().employeeId);
      return db.collection('expenses').update(params.id, validated(db, body));
    },
  },
  {
    method: 'DELETE', path: '/expenses/:id', permissions: [P.EXPENSE_CREATE],
    handler: ({ db, me, params }) => {
      editable(db, params.id, me().employeeId);
      db.collection('expenses').remove(params.id);
      return { ok: true };
    },
  },
  {
    method: 'GET', path: '/me/expense-balance', permissions: [P.EXPENSE_VIEW],
    handler: ({ db, me, query }) => expenseBalance(db, me().employeeId, monthOf(query) ?? istDate(nowISO()).slice(0, 7)),
  },
  {
    // Money received from management (adds to in-hand). Only people who may record it (front office).
    method: 'POST', path: '/me/advances', permissions: [P.ADVANCE_RECEIVE],
    handler: ({ db, me, body }) => {
      const amount = num(body.amount, 'amount', 1);
      if (!Number.isInteger(amount)) {
        throw errors.validation('validation.number', { field: 'amount' });
      }
      const giver = db.collection('users').get(str(body.givenBy, 'givenBy'));
      if (!giver || !giver.permissions.includes(P.FINANCE_AMOUNTS)) {
        throw errors.validation('validation.pattern');
      }
      const date = typeof body.date === 'string' && !Number.isNaN(Date.parse(body.date)) ? body.date : nowISO();
      if (istDate(date) > istDate(nowISO())) {
        throw errors.validation('error.futureDate');
      }
      return db.collection('advances').insert({ employeeId: me().employeeId, amount, date, givenBy: giver.id, remark: typeof body.remark === 'string' && body.remark.trim() ? body.remark.trim() : undefined });
    },
  },
  {
    // Who can hand over money: users who see finance amounts (MD / accounts).
    method: 'GET', path: '/me/advance-givers', permissions: [P.ADVANCE_RECEIVE],
    handler: ({ db }) => db.collection('users').where(u => u.permissions.includes(P.FINANCE_AMOUNTS)).map(u => ({ id: u.id, name: u.name, designation: db.collection('employees').get(u.employeeId)?.designation ?? '' })),
  },
  {
    method: 'GET', path: '/me/advances', permissions: [P.EXPENSE_VIEW],
    handler: ({ db, me, query }) => db.collection('advances').where(a => a.employeeId === me().employeeId && inMonth(a.date, monthOf(query)))
      .sort((a, b) => b.date.localeCompare(a.date)).map(a => ({ ...a, givenByName: db.collection('users').get(a.givenBy)?.name ?? '' })),
  },
  {
    // MD / chief accountant: every employee's given / spent / balance and month vs limit.
    method: 'GET', path: '/expenses/team', permissions: [P.FINANCE_AMOUNTS],
    handler: ({ db, query }) => {
      const month = monthOf(query) ?? istDate(nowISO()).slice(0, 7);
      return db.collection('employees').all()
        .filter(emp => db.collection('advances').where(a => a.employeeId === emp.id).length || db.collection('expenses').where(e => e.employeeId === emp.id).length)
        .map(emp => ({ employeeId: emp.id, name: emp.name, designation: emp.designation, ...expenseBalance(db, emp.id, month) }))
        .sort((a, b) => a.balance - b.balance);
    },
  },
  {
    method: 'GET', path: '/expenses/team/:employeeId', permissions: [P.FINANCE_AMOUNTS],
    handler: ({ db, params, query }) => {
      const month = monthOf(query) ?? istDate(nowISO()).slice(0, 7);
      const employee = db.collection('employees').get(params.employeeId);
      if (!employee) {
        throw errors.notFound('employee');
      }
      return {
        employee, balance: expenseBalance(db, employee.id, month),
        expenses: db.collection('expenses').where(e => e.employeeId === employee.id && inMonth(e.date, month)).sort((a, b) => b.date.localeCompare(a.date)),
        advances: db.collection('advances').where(a => a.employeeId === employee.id).sort((a, b) => b.date.localeCompare(a.date)),
      };
    },
  },
  { method: 'GET', path: '/me/payslips', permissions: [P.PAYSLIP_VIEW], handler: ({ db, me }) => db.collection('payslips').where(p => p.employeeId === me().employeeId).sort((a, b) => b.month.localeCompare(a.month)) },
  {
    method: 'GET', path: '/payslips/:id', permissions: [P.PAYSLIP_VIEW],
    handler: ({ db, me, params }) => {
      const p = db.collection('payslips').get(params.id);
      if (!p) {
        throw errors.notFound('payslip');
      }
      if (p.employeeId !== me().employeeId) {
        throw errors.forbidden();
      }
      return { ...p, employee: db.collection('employees').get(p.employeeId) ?? null };
    },
  },
  {
    method: 'GET', path: '/me/vehicle-documents', permissions: [P.DRIVER_DOCS],
    handler: ({ db, me }) => {
      const u = me();
      const today = istDate(nowISO());
      return db.collection('vehicleDocs').where(d => inScope(u.scope.vehicleIds, d.vehicleId)).map(d => {
        const v = db.collection('vehicles').get(d.vehicleId);
        return { ...d, vehicleName: v?.name ?? '', regNo: v?.regNo, daysLeft: dayjs(istDate(d.expiryDate)).diff(dayjs(today), 'day') };
      });
    },
  },
];
