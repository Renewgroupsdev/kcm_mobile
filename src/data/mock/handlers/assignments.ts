import dayjs from 'dayjs';
import { errors } from '@/core/api/errors';
import { P } from '@/core/permissions';
import { istDate, nowISO } from '@/core/utils/date';
import { AssignedJob, AssignOptions, WorkAssignment } from '@/domain/models';
import { MockDatabase } from '../db';
import { allStaff, leavesOf } from './frontOffice';
import { Route } from './types';
import { notify, str } from './util';
import { isLeaveOpen, leaveOn } from '@/domain/rules';

const dateOf = (q: { date?: unknown }): string => (typeof q.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(q.date) ? q.date : istDate(nowISO()));
const onDay = (a: WorkAssignment, date: string): boolean => istDate(a.allocatedStart) === date;
const hhmm = (v: unknown, field: string): string => {
  const s = str(v, field);
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(s)) {
    throw errors.validation('validation.required', { field });
  }
  return s;
};
/** IST wall-clock time on a date as an ISO string. */
const at = (date: string, time: string): string => dayjs(`${date}T${time}:00+05:30`).toISOString();

function assignRoles(db: MockDatabase) {
  const roles = db.collection('config').get('app')?.frontOffice.assignRoles ?? [];
  return allStaff(db).filter(s => roles.includes(s.role));
}

function options(db: MockDatabase, date: string, exclude?: string): AssignOptions {
  const day = db.collection('assignments').where(a => onDay(a, date) && a.id !== exclude);
  const sites = db.collection('sites').where(s => s.status === 'RUNNING');
  return {
    date,
    customers: db.collection('customers').all().map(c => ({ id: c.id, name: c.name })).sort((a, b) => a.name.localeCompare(b.name)),
    sites: sites.map(s => ({ id: s.id, name: s.name, customerId: s.customerId, address: s.address })),
    vehicles: db.collection('vehicles').where(v => v.status !== 'SOLD').map(v => ({
      id: v.id, name: v.name, regNo: v.regNo, type: v.type, status: v.status, busy: day.some(a => a.vehicleId === v.id), unavailable: v.status === 'REPAIR',
    })),
    people: assignRoles(db).map(s => ({
      employeeId: s.employee.id, name: s.employee.name, phone: s.employee.phone, role: s.role, onLeave: !!leaveOn(leavesOf(db, s.employee.id), date),
      jobs: day.filter(a => a.employeeId === s.employee.id).length,
    })).sort((a, b) => a.name.localeCompare(b.name)),
  };
}

function jobView(db: MockDatabase, a: WorkAssignment): AssignedJob {
  const v = db.collection('vehicles').get(a.vehicleId);
  const site = db.collection('sites').get(a.siteId);
  const staff = allStaff(db).find(s => s.employee.id === a.employeeId);
  return {
    id: a.id, date: a.date, start: a.allocatedStart, end: a.allocatedEnd, status: a.status, vehicleId: a.vehicleId, vehicleName: v?.name ?? a.vehicleId, vehicleType: v?.type ?? 'OTHER',
    siteId: a.siteId, siteName: site?.name ?? a.siteId, customerName: site ? db.collection('customers').get(site.customerId)?.name : undefined,
    employeeId: a.employeeId, personName: db.collection('employees').get(a.employeeId)?.name ?? a.employeeId, role: staff?.role,
  };
}


/** Checks a job request and returns its parts. `selfId` is the job being edited (it must not clash with itself). */
function plan(db: MockDatabase, body: Record<string, unknown>, selfId?: string) {
  const date = str(body.date, 'date').slice(0, 10);
  const startTime = hhmm(body.startTime, 'startTime');
  const endTime = hhmm(body.endTime, 'endTime');
  const today = istDate(nowISO());
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < today) {
    throw errors.validation('error.pastDate');
  }
  if (endTime <= startTime) {
    throw errors.validation('error.endBeforeStart');
  }
  const site = db.collection('sites').get(str(body.siteId, 'siteId'));
  const vehicle = db.collection('vehicles').get(str(body.vehicleId, 'vehicleId'));
  const person = assignRoles(db).find(s => s.employee.id === body.employeeId);
  if (!site || !vehicle) {
    throw errors.notFound(!site ? 'site' : 'vehicle');
  }
  if (!person) {
    throw errors.validation('validation.required', { field: 'employeeId' });
  }
  if (vehicle.status === 'REPAIR' || vehicle.status === 'SOLD') {
    throw errors.conflict('error.vehicleUnavailable');
  }
  if (db.collection('assignments').count(a => a.id !== selfId && a.vehicleId === vehicle.id && onDay(a, date)) > 0) {
    throw errors.conflict('error.vehicleAssigned');
  }
  const leave = leavesOf(db, person.employee.id);
  if (leaveOn(leave, date) || (date === today && leave.some(isLeaveOpen))) {
    throw errors.conflict('error.onLeave');
  }
  return { date, startTime, endTime, today, site, vehicle, person };
}

/** Today's job moves the vehicle's current site / customer / operator; the person is told. */
function publish(db: MockDatabase, a: WorkAssignment, p: ReturnType<typeof plan>): void {
  if (p.date === p.today) {
    db.collection('vehicles').update(p.vehicle.id, { currentAssignment: { customerId: p.site.customerId, siteId: p.site.id, startDate: nowISO(), operatorId: p.person.userId } });
  }
  notify(db, [p.person.userId], 'WORK_ASSIGNED', 'notification.workAssigned', { vehicle: p.vehicle.name, site: p.site.name }, 'assignment', a.id);
}

export const assignmentRoutes: Route[] = [
  { method: 'GET', path: '/frontoffice/assign-options', permissions: [P.WORK_ASSIGN], handler: ({ db, query }) => options(db, dateOf(query), typeof query.exclude === 'string' ? query.exclude : undefined) },
  {
    method: 'GET', path: '/frontoffice/assignments', permissions: [P.WORK_ASSIGN],
    handler: ({ db, query }) => {
      const date = dateOf(query);
      return db.collection('assignments').where(a => onDay(a, date)).sort((a, b) => a.allocatedStart.localeCompare(b.allocatedStart)).map(a => jobView(db, a));
    },
  },
  {
    // Plans one job: which vehicle, at which site (the customer comes from the site), who drives / operates it, and when.
    method: 'POST', path: '/frontoffice/assignments', permissions: [P.WORK_ASSIGN],
    handler: ({ db, body }) => {
      const p = plan(db, body);
      const a = db.collection('assignments').insert({
        workOrderId: db.collection('workOrders').where(o => o.vehicleId === p.vehicle.id && o.siteId === p.site.id)[0]?.id, employeeId: p.person.employee.id, vehicleId: p.vehicle.id, siteId: p.site.id,
        date: at(p.date, '00:00'), allocatedStart: at(p.date, p.startTime), allocatedEnd: at(p.date, p.endTime), status: 'ASSIGNED',
      });
      publish(db, a, p);
      return jobView(db, a);
    },
  },
  {
    // Change a job that has not started: vehicle, site, person, day or time.
    method: 'PUT', path: '/frontoffice/assignments/:id', permissions: [P.WORK_ASSIGN],
    handler: ({ db, params, body }) => {
      const prev = db.collection('assignments').get(params.id);
      if (!prev) {
        throw errors.notFound('assignment');
      }
      if (prev.status !== 'ASSIGNED') {
        throw errors.conflict('error.workAlreadyStarted');
      }
      const p = plan(db, body, prev.id);
      const a = db.collection('assignments').update(prev.id, {
        workOrderId: db.collection('workOrders').where(o => o.vehicleId === p.vehicle.id && o.siteId === p.site.id)[0]?.id, employeeId: p.person.employee.id, vehicleId: p.vehicle.id, siteId: p.site.id,
        date: at(p.date, '00:00'), allocatedStart: at(p.date, p.startTime), allocatedEnd: at(p.date, p.endTime),
      });
      publish(db, a, p);
      return jobView(db, a);
    },
  },
  {
    // Only a job that has not started can be taken back.
    method: 'DELETE', path: '/frontoffice/assignments/:id', permissions: [P.WORK_ASSIGN],
    handler: ({ db, params }) => {
      const a = db.collection('assignments').get(params.id);
      if (!a) {
        throw errors.notFound('assignment');
      }
      if (a.status !== 'ASSIGNED') {
        throw errors.conflict('error.workAlreadyStarted');
      }
      db.collection('assignments').remove(a.id);
      return { ok: true };
    },
  },
];
