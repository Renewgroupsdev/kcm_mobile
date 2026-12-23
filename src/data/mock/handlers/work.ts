import { errors } from '@/core/api/errors';
import { calcActualHours, calcOvertimeHours } from '@/domain/rules';
import { Photo } from '@/domain/models';
import { P } from '@/core/permissions';
import { diffHours, nowISO } from '@/core/utils/date';
import { Route } from './types';
import { MockDatabase } from '../db';
import { WorkAssignment } from '@/domain/models';
import { inScope, notify, str, usersWithPermission } from './util';

const isPhoto = (p: unknown): p is Photo => !!p && typeof p === 'object' && typeof (p as Photo).uri === 'string' && typeof (p as Photo).capturedAt === 'string';

/** Assignment + joined display data (vehicle, site, customer, Sunday policy, work log, site in-charge). */
function view(db: MockDatabase, a: WorkAssignment) {
  const site = db.collection('sites').get(a.siteId);
  const order = db.collection('workOrders').get(a.workOrderId ?? '');
  const inCharge = db.collection('users').where(u => u.roles.includes('SITE_INCHARGE') && inScope(u.scope.siteIds, a.siteId))[0];
  return {
    ...a, vehicle: db.collection('vehicles').get(a.vehicleId), site,
    customerName: site ? db.collection('customers').get(site.customerId)?.name : undefined,
    sundayPolicy: order?.sundayPolicy,
    log: db.collection('workLogs').where(l => l.assignmentId === a.id)[0] ?? null,
    inCharge: inCharge ? { name: inCharge.name, phone: inCharge.phone } : null,
  };
}

export const workRoutes: Route[] = [
  {
    method: 'GET', path: '/me/assignments', permissions: [P.WORKLOG_VIEW],
    handler: ({ db, me, query }) => {
      const u = me();
      const date = typeof query.date === 'string' ? query.date.slice(0, 10) : undefined;
      return db.collection('assignments')
        .where(a => a.employeeId === u.employeeId && (!date || a.date.slice(0, 10) === date || a.allocatedStart.slice(0, 10) === date))
        .map(a => view(db, a))
        .sort((a, b) => a.allocatedStart.localeCompare(b.allocatedStart));
    },
  },
  {
    method: 'GET', path: '/assignments/:id', permissions: [P.WORKLOG_VIEW],
    handler: ({ db, me, params }) => {
      const a = db.collection('assignments').get(params.id);
      if (!a) {
        throw errors.notFound('assignment');
      }
      if (a.employeeId !== me().employeeId) {
        throw errors.forbidden();
      }
      const day = a.allocatedStart.slice(0, 10);
      const summary = db.collection('dailySummaries').where(x => x.vehicleId === a.vehicleId && x.date.slice(0, 10) === day)[0];
      return { ...view(db, a), workOrder: db.collection('workOrders').get(a.workOrderId ?? ''), engineHours: summary?.engineHours ?? null };
    },
  },
  {
    // Start photo -> start time comes ONLY from the photo (device time); server time is stored beside it.
    method: 'POST', path: '/worklogs/start', permissions: [P.WORKLOG_CREATE],
    handler: ({ db, me, body }) => {
      const a = db.collection('assignments').get(str(body.assignmentId, 'assignmentId'));
      if (!a) {
        throw errors.notFound('assignment');
      }
      if (a.employeeId !== me().employeeId) {
        throw errors.forbidden();
      }
      if (a.status !== 'ASSIGNED') {
        throw errors.conflict('error.workAlreadyStarted');
      }
      if (a.date.slice(0, 10) !== nowISO().slice(0, 10) && a.allocatedStart.slice(0, 10) !== nowISO().slice(0, 10)) {
        throw errors.validation('error.notToday');
      }
      if (db.collection('assignments').count(x => x.vehicleId === a.vehicleId && x.id !== a.id && x.status === 'STARTED') > 0) {
        throw errors.conflict('error.vehicleBusy');
      }
      if (!isPhoto(body.photo)) {
        throw errors.validation('validation.photoRequired');
      }
      const photo = { ...body.photo, serverReceivedAt: nowISO() };
      // body.id = client-generated id so an offline END can reference this log before START has synced
      const log = db.collection('workLogs').insert({
        id: typeof body.id === 'string' ? body.id : undefined, assignmentId: a.id, employeeId: a.employeeId, vehicleId: a.vehicleId, siteId: a.siteId, startPhoto: photo, startTime: photo.capturedAt,
        startLocation: photo.lat != null && photo.lng != null ? { lat: photo.lat, lng: photo.lng } : undefined,
        outsideSite: body.outsideSite === true || undefined,
      });
      db.collection('assignments').update(a.id, { status: 'STARTED' });
      return log;
    },
  },
  {
    method: 'POST', path: '/worklogs/:id/end', permissions: [P.WORKLOG_CREATE],
    handler: ({ db, me, params, body }) => {
      const log = db.collection('workLogs').get(params.id);
      if (!log) {
        throw errors.notFound('worklog');
      }
      if (log.employeeId !== me().employeeId) {
        throw errors.forbidden();
      }
      if (log.endTime) {
        throw errors.conflict('error.workAlreadyEnded');
      }
      if (!isPhoto(body.photo)) {
        throw errors.validation('validation.photoRequired');
      }
      const a = db.collection('assignments').get(log.assignmentId);
      const photo = { ...body.photo, serverReceivedAt: nowISO() };
      if (photo.capturedAt <= log.startTime) {
        throw errors.validation('error.endBeforeStart');
      }
      const actual = calcActualHours(log.startTime, photo.capturedAt);
      const allocated = a ? diffHours(a.allocatedStart, a.allocatedEnd) : 8;
      const updated = db.collection('workLogs').update(log.id, {
        endPhoto: photo, endTime: photo.capturedAt, actualHours: actual, overtimeHours: calcOvertimeHours(actual, allocated),
        endLocation: photo.lat != null && photo.lng != null ? { lat: photo.lat, lng: photo.lng } : undefined,
        remark: typeof body.remark === 'string' ? body.remark : undefined,
        outsideSite: log.outsideSite || body.outsideSite === true || undefined,
      });
      if (a) {
        db.collection('assignments').update(a.id, { status: 'COMPLETED' });
      }
      if ((updated.overtimeHours ?? 0) > 0) {
        const siteHeads = db.collection('users').where(u => u.roles.includes('SITE_INCHARGE') && inScope(u.scope.siteIds, log.siteId)).map(u => u.id);
        notify(db, [...siteHeads, ...usersWithPermission(db, P.FINANCE_VIEW)], 'OVERTIME', 'notification.work.overtime', { hours: updated.overtimeHours ?? 0, vehicle: db.collection('vehicles').get(log.vehicleId)?.name ?? '' }, 'worklog', log.id);
      }
      return updated;
    },
  },
  {
    method: 'GET', path: '/worklogs', permissions: [P.WORKLOG_VIEW, P.VEHICLE_HISTORY],
    handler: ({ db, me, query }) => {
      const u = me();
      const own = !u.permissions.includes(P.VEHICLE_HISTORY);
      return db.collection('workLogs')
        .where(l =>
          (own ? l.employeeId === u.employeeId : true) &&
          (!query.vehicleId || l.vehicleId === query.vehicleId) &&
          (!query.from || l.startTime >= String(query.from)) &&
          (!query.to || l.startTime <= String(query.to)),
        )
        .sort((a, b) => b.startTime.localeCompare(a.startTime));
    },
  },
];
