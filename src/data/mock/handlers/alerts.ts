import { errors } from '@/core/api/errors';
import { P } from '@/core/permissions';
import { istDate, nowISO } from '@/core/utils/date';
import { TrackingAlert, User } from '@/domain/models';
import { AlertDetail, AlertView } from '@/domain/models/views';
import { alertGroup } from '@/domain/rules';
import { MockDatabase } from '../db';
import { Route } from './types';
import { canSeeVehicle, inScope, notify, str } from './util';

const view = (db: MockDatabase, a: TrackingAlert): AlertView => ({ ...a, vehicleName: db.collection('vehicles').get(a.vehicleId)?.name ?? '', siteName: db.collection('sites').get(a.siteId ?? '')?.name ?? null });

function load(db: MockDatabase, id: string, user: User): TrackingAlert {
  const a = db.collection('alerts').get(id);
  if (!a) {
    throw errors.notFound('alert');
  }
  const v = db.collection('vehicles').get(a.vehicleId);
  if (!v || !canSeeVehicle(user, v)) {
    throw errors.forbidden();
  }
  return a;
}

export const alertRoutes: Route[] = [
  {
    method: 'GET', path: '/alerts', permissions: [P.ALERT_VIEW, P.ALERT_REASON],
    handler: ({ db, me, query }) => {
      const u = me();
      const seen = (a: TrackingAlert) => { const v = db.collection('vehicles').get(a.vehicleId); return !!v && canSeeVehicle(u, v); };
      return db.collection('alerts')
        .where(a => seen(a) && (a.siteId === undefined || inScope(u.scope.siteIds, a.siteId))
          && (!query.status || a.status === query.status) && (!query.type || a.type === query.type) && (!query.group || alertGroup(a.type) === query.group) && (!query.siteId || a.siteId === query.siteId))
        .sort((a, b) => b.at.localeCompare(a.at)).map(a => view(db, a));
    },
  },
  {
    method: 'GET', path: '/alerts/:id', permissions: [P.ALERT_VIEW, P.ALERT_REASON],
    handler: ({ db, me, params }): AlertDetail => {
      const a = load(db, params.id, me());
      const v = db.collection('vehicles').get(a.vehicleId);
      const op = db.collection('users').get(v?.currentAssignment?.operatorId ?? '');
      const rs = db.collection('readings').where(r => r.vehicleId === a.vehicleId && istDate(r.ts) === istDate(a.at)).sort((x, y) => x.ts.localeCompare(y.ts));
      const k = rs.findIndex(r => r.ts >= a.at);
      const asg = db.collection('assignments').where(x => x.vehicleId === a.vehicleId && istDate(x.allocatedStart) === istDate(a.at))[0];
      const fuel = a.type.startsWith('FUEL_DROP');
      return {
        ...view(db, a), siteName: view(db, a).siteName ?? null, regNo: v?.regNo, operatorPhone: op?.phone ?? null, operatorName: op?.name ?? null,
        before: fuel && k > 0 ? rs[k - 1].fuelLitres : undefined, after: fuel && k >= 0 ? rs[k].fuelLitres : undefined,
        allocatedWindow: asg ? { start: asg.allocatedStart, end: asg.allocatedEnd } : undefined,
      };
    },
  },
  {
    // Operator gives a reason (REASON_GIVEN). Office with alert.resolve may resolve: remark required -> CLOSED, kept in vehicle history.
    method: 'POST', path: '/alerts/:id/reason', permissions: [P.ALERT_REASON, P.ALERT_RESOLVE],
    handler: ({ db, me, params, body }) => {
      const u = me();
      const a = load(db, params.id, u);
      if (a.status === 'CLOSED') {
        throw errors.conflict('error.alertClosed');
      }
      const resolve = body.resolve === true;
      if (resolve && !u.permissions.includes(P.ALERT_RESOLVE)) {
        throw errors.forbidden();
      }
      const reason = str(body.reason, 'reason');
      const remark = str(body.remark, 'remark');
      const now = nowISO();
      return db.collection('alerts').update(a.id, resolve
        ? { status: 'CLOSED', reason: a.reason ?? reason, remark, closedBy: u.id, closedAt: now, reasonBy: a.reasonBy ?? u.id, reasonAt: a.reasonAt ?? now }
        : { status: 'REASON_GIVEN', reason, remark, reasonBy: u.id, reasonAt: now });
    },
  },
  {
    // Office asks the operator for a reason: notification + the alert shows in his tracking.alerts list.
    method: 'POST', path: '/alerts/:id/ask-operator', permissions: [P.ALERT_RESOLVE],
    handler: ({ db, me, params }) => {
      const u = me();
      const a = load(db, params.id, u);
      if (a.status === 'CLOSED') {
        throw errors.conflict('error.alertClosed');
      }
      const v = db.collection('vehicles').get(a.vehicleId);
      const op = v?.currentAssignment?.operatorId;
      if (!op) {
        throw errors.validation('error.noOperator');
      }
      notify(db, [op], 'ALERT', 'notification.alert.askReason', { vehicle: v?.name ?? '', type: a.type }, 'alert', a.id);
      return db.collection('alerts').update(a.id, { askedAt: nowISO(), askedBy: u.id });
    },
  },
];
