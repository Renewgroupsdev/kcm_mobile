import { errors } from '@/core/api/errors';
import { P } from '@/core/permissions';
import { isInsidePolygon } from '@/core/services/location/geo';
import { nowISO } from '@/core/utils/date';
import { movementStatus } from '@/domain/rules';
import { MachineryMovement, Photo, User, WorkflowDefinition } from '@/domain/models';
import { ApprovalItem, MovementView } from '@/domain/models/views';
import { MockDatabase } from '../db';
import { Route } from './types';
import { inScope, notify, usersWithPermission } from './util';

const visible = (u: User, m: MachineryMovement) => u.scope.siteIds === '*' || inScope(u.scope.siteIds, m.toSiteId);

function mvMeta(db: MockDatabase, m: MachineryMovement, u: User): MovementView {
  const v = db.collection('vehicles').get(m.vehicleId);
  const site = m.toSiteId ? db.collection('sites').get(m.toSiteId) : undefined;
  const status = movementStatus(m);
  const gps = site ? db.collection('readings').where(r => r.vehicleId === m.vehicleId && r.ts >= m.date && isInsidePolygon(r, site.boundary))[0] : undefined;
  return {
    ...m, vehicleName: v?.name ?? '', regNo: v?.regNo ?? '', chassisNo: v?.chassisNo ?? '', vehicleType: v?.type ?? '', status,
    siteName: site?.name, customerName: site ? db.collection('customers').get(site.customerId)?.name : undefined, gpsReachedAt: gps?.ts, destBoundary: site?.boundary,
    canApprove: u.permissions.includes(P.MOVEMENT_APPROVE) && m.process === 'SPECIAL' && m.mdApproval?.status === 'PENDING',
    canConfirmArrival: u.permissions.includes(P.MOVEMENT_ARRIVAL) && status === 'IN_TRANSIT' && visible(u, m),
  };
}

export function movementApprovalItem(db: MockDatabase, m: MachineryMovement, u: User): ApprovalItem {
  const wf = db.collection('workflows').get('MACHINERY_SPECIAL') as WorkflowDefinition | undefined;
  const st = m.mdApproval?.status;
  return {
    kind: 'MACHINERY', id: m.id, number: m.challanNo, date: m.date, siteName: m.toPlace, priority: 'NORMAL', total: m.value, status: st ?? 'PENDING',
    requestedByName: db.collection('vehicles').get(m.vehicleId)?.name ?? '',
    stages: [{ labelKey: wf?.stages[0].labelKey ?? 'approval.stage.md', state: st === 'APPROVED' ? 'approved' : st === 'REJECTED' ? 'rejected' : 'current' }],
    canApprove: u.permissions.includes(P.MOVEMENT_APPROVE) && st === 'PENDING', waitingSince: m.date, decidedByMe: m.mdApproval?.byUserId === u.id,
  };
}

const find = (db: MockDatabase, id: string): MachineryMovement => {
  const m = db.collection('movements').get(id);
  if (!m) {
    throw errors.notFound('movement');
  }
  return m;
};

export const movementRoutes: Route[] = [
  {
    method: 'GET', path: '/machinery-movements', permissions: [P.MOVEMENT_VIEW],
    handler: ({ db, me, query }) => {
      const u = me();
      return db.collection('movements').where(m => visible(u, m) && (!query.process || m.process === query.process))
        .sort((a, b) => b.date.localeCompare(a.date)).map(m => mvMeta(db, m, u));
    },
  },
  {
    method: 'GET', path: '/machinery-movements/:id', permissions: [P.MOVEMENT_VIEW],
    handler: ({ db, me, params }) => {
      const m = find(db, params.id);
      if (!visible(me(), m)) {
        throw errors.forbidden();
      }
      return mvMeta(db, m, me());
    },
  },
  {
    method: 'POST', path: '/machinery-movements/:id/decision', permissions: [P.MOVEMENT_APPROVE],
    handler: ({ db, me, params, body }) => {
      const m = find(db, params.id);
      if (m.process !== 'SPECIAL' || m.mdApproval?.status !== 'PENDING') {
        throw errors.conflict('error.noApprovalNeeded');
      }
      if (body.action !== 'APPROVE' && body.action !== 'REJECT') {
        throw errors.validation('validation.required', { field: 'action' });
      }
      const remark = typeof body.remark === 'string' ? body.remark.trim() : '';
      if (body.action === 'REJECT' && !remark) {
        throw errors.validation('validation.required', { field: 'remark' });
      }
      const step = { ...m.mdApproval, status: body.action === 'APPROVE' ? ('APPROVED' as const) : ('REJECTED' as const), byUserId: me().id, at: nowISO(), remark: remark || undefined };
      const upd = db.collection('movements').update(m.id, { mdApproval: step });
      const vname = db.collection('vehicles').get(m.vehicleId)?.name ?? '';
      notify(db, usersWithPermission(db, P.MOVEMENT_ARRIVAL), 'MOVEMENT', body.action === 'APPROVE' ? 'notification.movement.approved' : 'notification.movement.rejected', { vehicle: vname }, 'movement', m.id);
      return mvMeta(db, upd, me());
    },
  },
  {
    // Arrival: live photo + GPS. Outside the destination boundary needs a reason.
    method: 'POST', path: '/machinery-movements/:id/arrival', permissions: [P.MOVEMENT_ARRIVAL],
    handler: ({ db, me, params, body }) => {
      const m = find(db, params.id);
      if (!visible(me(), m)) {
        throw errors.forbidden();
      }
      if (m.arrival) {
        throw errors.conflict('error.alreadyArrived');
      }
      if (movementStatus(m) !== 'IN_TRANSIT') {
        throw errors.conflict('error.approvalPending');
      }
      const photo = body.photo as Photo | undefined;
      if (!photo?.uri || !photo.capturedAt) {
        throw errors.validation('validation.photoRequired');
      }
      const site = m.toSiteId ? db.collection('sites').get(m.toSiteId) : undefined;
      const outside = !!site && !(photo.lat !== undefined && photo.lng !== undefined && isInsidePolygon({ lat: photo.lat, lng: photo.lng }, site.boundary));
      const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
      if (outside && !reason) {
        throw errors.validation('movement.err.reasonRequired');
      }
      const upd = db.collection('movements').update(m.id, {
        arrival: { confirmedBy: me().id, at: photo.capturedAt, photo: { ...photo, serverReceivedAt: nowISO() }, outsideSite: outside || undefined, reason: reason || undefined },
      });
      if (site) {
        db.collection('vehicles').update(m.vehicleId, { currentAssignment: { customerId: site.customerId, siteId: site.id, startDate: nowISO() } });
      }
      return mvMeta(db, upd, me());
    },
  },
];
