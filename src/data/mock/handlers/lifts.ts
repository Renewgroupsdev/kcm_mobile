import dayjs from 'dayjs';
import { errors } from '@/core/api/errors';
import { P } from '@/core/permissions';
import { istDate, nowISO } from '@/core/utils/date';
import { Photo, VehicleLiftRow, VehicleLiftsTab, WorkSummary } from '@/domain/models';
import { MockDatabase } from '../db';
import { Range } from './pnl';
import { Route } from './types';
import { num, str } from './util';

const r2 = (n: number): number => Math.round(n * 100) / 100;

/** The lift records of a vehicle in a range, newest first, with totals. Used by GET /vehicles/:id/history?tab=lifts. */
export function liftsTab(db: MockDatabase, vehicleId: string, r: Range): VehicleLiftsTab {
  const rows: VehicleLiftRow[] = db.collection('lifts')
    .where(l => l.vehicleId === vehicleId && istDate(l.date) >= r.from && istDate(l.date) <= r.to)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
    .map(l => ({
      ...l, siteName: db.collection('sites').get(l.siteId ?? '')?.name, customerName: db.collection('customers').get(l.customerId ?? '')?.name,
      operatorName: db.collection('users').get(l.operatorId ?? '')?.name, enteredByName: db.collection('users').get(l.enteredBy)?.name,
    }));
  return {
    from: r.from, to: r.to, totalTons: r2(rows.reduce((s, l) => s + l.tons, 0)), totalLifts: rows.reduce((s, l) => s + (l.lifts ?? 0), 0),
    days: new Set(rows.map(l => istDate(l.date))).size, rows,
  };
}

export const liftRoutes: Route[] = [
  { method: 'GET', path: '/frontoffice/work-summary', permissions: [P.VEHICLE_WORK], handler: ({ db }) => workSummary(db) },
  {
    // Front office records the work a crane did (tons lifted). Site / customer / operator are taken from the vehicle's current assignment.
    method: 'POST', path: '/vehicles/:id/lifts', permissions: [P.LIFT_ADD],
    handler: ({ db, me, params, body }) => {
      const v = db.collection('vehicles').get(params.id);
      if (!v) {
        throw errors.notFound('vehicle');
      }
      const tons = num(body.tons, 'tons', 0.01);
      if (tons > 1000) {
        throw errors.validation('validation.max', { value: 1000 });
      }
      const date = typeof body.date === 'string' && !Number.isNaN(Date.parse(body.date)) ? body.date : nowISO();
      if (istDate(date) > istDate(nowISO())) {
        throw errors.validation('error.futureDate');
      }
      const lifts = body.lifts === undefined || body.lifts === null || body.lifts === '' ? undefined : num(body.lifts, 'lifts', 1);
      const remark = typeof body.remark === 'string' && body.remark.trim() ? body.remark.trim() : undefined;
      const a = v.currentAssignment;
      return db.collection('lifts').insert({
        vehicleId: v.id, date, load: str(body.load, 'load').trim(), tons: r2(tons), lifts: lifts === undefined ? undefined : Math.round(lifts), siteId: a?.siteId, customerId: a?.customerId, operatorId: a?.operatorId,
        remark, photo: body.photo as Photo | undefined, enteredBy: me().id, createdAt: nowISO(),
      });
    },
  },
];

export function workSummary(db: MockDatabase): WorkSummary {
  const today = istDate(nowISO());
  const from = dayjs(today).subtract((dayjs(today).day() + 6) % 7, 'day').format('YYYY-MM-DD');
  const lifts = db.collection('lifts').where(l => istDate(l.date) >= from && istDate(l.date) <= today);
  const sum = (xs: typeof lifts, k: 'tons' | 'lifts') => r2(xs.reduce((s, l) => s + (l[k] ?? 0), 0));
  const day = lifts.filter(l => istDate(l.date) === today);
  const live = db.collection('vehicles').where(v => v.status !== 'SOLD');
  const by = new Map<string, { tons: number; todayTons: number }>();
  lifts.forEach(l => {
    const e = by.get(l.vehicleId) ?? { tons: 0, todayTons: 0 };
    e.tons = r2(e.tons + l.tons);
    e.todayTons = istDate(l.date) === today ? r2(e.todayTons + l.tons) : e.todayTons;
    by.set(l.vehicleId, e);
  });
  return {
    today: { tons: sum(day, 'tons'), lifts: sum(day, 'lifts') }, week: { tons: sum(lifts, 'tons'), lifts: sum(lifts, 'lifts'), from, to: today },
    fleet: { total: live.length, working: live.filter(v => v.status === 'WORKING').length, idle: live.filter(v => v.status === 'IDLE').length, repair: live.filter(v => v.status === 'REPAIR').length },
    plannedToday: db.collection('assignments').count(a => istDate(a.allocatedStart) === today),
    board: live.filter(v => v.status === 'WORKING').map(v => ({
      vehicleId: v.id, name: v.name, type: v.type, siteName: db.collection('sites').get(v.currentAssignment?.siteId ?? '')?.name,
      operatorName: db.collection('users').get(v.currentAssignment?.operatorId ?? '')?.name, todayTons: by.get(v.id)?.todayTons ?? 0,
    })).sort((a, b) => b.todayTons - a.todayTons || a.name.localeCompare(b.name)).slice(0, 4),
  };
}
