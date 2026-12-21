import { errors } from '@/core/api/errors';
import { P } from '@/core/permissions';
import { nowISO } from '@/core/utils/date';
import { applyDecision, canApprove, currentStep, totalMismatch } from '@/domain/rules';
import { ApprovalStep, FundRequest, WorkflowDefinition } from '@/domain/models';
import { ApprovalItem, ApprovalKind, ApprovalSegment } from '@/domain/models/views';
import { MockDatabase } from '../db';
import { Route } from './types';
import { notify, usersWithRole } from './util';

export { gadarRoutes } from './gadar';
export { movementRoutes, movementApprovalItem } from './movements';
import { movementApprovalItem } from './movements';
import { purchaseApprovalItem, transferApprovalItem } from './inventoryApprovals';

type Approver = { id: string; permissions: string[]; roles: FundRequest['approvals'][0]['roleRequired'][] };

const withMeta = (db: MockDatabase, r: FundRequest, user: Approver) => ({
  ...r, siteName: db.collection('sites').get(r.siteId)?.name ?? '', requesterName: db.collection('users').get(r.requestedBy)?.name ?? '',
  step: currentStep(r) ?? null, canApprove: canApprove(user, r), mismatch: totalMismatch(r),
});

const STATE: Record<ApprovalStep['status'], 'approved' | 'current' | 'pending' | 'rejected'> = { APPROVED: 'approved', PENDING: 'current', WAITING: 'pending', REJECTED: 'rejected' };

function fundApprovalItem(db: MockDatabase, r: FundRequest, u: Approver): ApprovalItem {
  const wf = db.collection('workflows').get('FUND_REQUEST') as WorkflowDefinition | undefined;
  return {
    kind: 'FUND', id: r.id, number: r.number, date: r.date, siteName: db.collection('sites').get(r.siteId)?.name ?? '', department: r.department,
    priority: r.priority, total: r.total, status: r.status, requestedByName: db.collection('users').get(r.requestedBy)?.name ?? '',
    stages: r.approvals.map(a => ({ labelKey: wf?.stages.find(s => s.stage === a.stage)?.labelKey ?? `approval.stage.${a.stage}`, state: STATE[a.status] })),
    canApprove: canApprove(u, r), waitingSince: r.approvals.filter(a => a.status === 'APPROVED').map(a => a.at ?? r.date).sort().pop() ?? r.date,
    decidedByMe: r.approvals.some(a => a.byUserId === u.id),
  };
}

export const fundRoutes: Route[] = [
  {
    // Requests waiting for THIS user's stage (MD sees stage 4 only). Kept for badges / widgets.
    method: 'GET', path: '/approvals/inbox', permissions: [P.FUND_VIEW],
    handler: ({ db, me }) => {
      const u = me();
      return db.collection('funds').where(r => canApprove(u, r)).sort((a, b) => b.date.localeCompare(a.date)).map(r => withMeta(db, r, u));
    },
  },
  {
    // Generic approval inbox: ?segment=PENDING|DECIDED|ALL (ALL = MD only) &type=FUND|MACHINERY
    method: 'GET', path: '/approvals', permissions: [P.FUND_VIEW, P.MOVEMENT_APPROVE, P.PURCHASE_APPROVE, P.TRANSFER_APPROVE],
    handler: ({ db, me, query }) => {
      const u = me();
      const seg = (query.segment as ApprovalSegment | undefined) ?? 'PENDING';
      const type = query.type as ApprovalKind | undefined;
      if (seg === 'ALL' && !u.roles.includes('MD')) {
        throw errors.forbidden();
      }
      const items: ApprovalItem[] = [];
      if (u.permissions.includes(P.FUND_VIEW) && (!type || type === 'FUND')) {
        db.collection('funds').all().forEach(r => items.push(fundApprovalItem(db, r, u)));
      }
      if (u.permissions.includes(P.MOVEMENT_APPROVE) && (!type || type === 'MACHINERY')) {
        db.collection('movements').where(m => m.process === 'SPECIAL').forEach(m => items.push(movementApprovalItem(db, m, u)));
      }
      if (u.permissions.includes(P.PURCHASE_APPROVE) && (!type || type === 'PURCHASE')) {
        db.collection('purchaseRequests').all().forEach(r => items.push(purchaseApprovalItem(db, r, u)));
      }
      if (u.permissions.includes(P.TRANSFER_APPROVE) && (!type || type === 'TRANSFER')) {
        db.collection('transfers').all().forEach(t => items.push(transferApprovalItem(db, t, u)));
      }
      const pick = (i: ApprovalItem) => (seg === 'PENDING' ? i.canApprove : seg === 'DECIDED' ? i.decidedByMe : true);
      return items.filter(pick).sort((a, b) => b.date.localeCompare(a.date));
    },
  },
  {
    method: 'GET', path: '/workflows/:id', permissions: [P.FUND_VIEW, P.MOVEMENT_APPROVE, P.PURCHASE_APPROVE, P.TRANSFER_APPROVE],
    handler: ({ db, params }) => {
      const w = db.collection('workflows').get(params.id);
      if (!w) {
        throw errors.notFound('workflow');
      }
      return w;
    },
  },
  {
    method: 'GET', path: '/fund-requests/:id', permissions: [P.FUND_VIEW],
    handler: ({ db, me, params }) => {
      const r = db.collection('funds').get(params.id);
      if (!r) {
        throw errors.notFound('fund request');
      }
      return withMeta(db, r, me());
    },
  },
  {
    method: 'POST', path: '/fund-requests/:id/decision', permissions: [P.FUND_VIEW],
    handler: ({ db, me, params, body }) => {
      const u = me();
      const r = db.collection('funds').get(params.id);
      if (!r) {
        throw errors.notFound('fund request');
      }
      if (r.status !== 'PENDING') {
        throw errors.conflict('error.immutable'); // rejected / approved requests never change
      }
      if (r.approvals.some(a => a.byUserId === u.id)) {
        throw errors.conflict('error.alreadyDecided');
      }
      if (!canApprove(u, r)) {
        throw errors.forbidden('error.notYourStage');
      }
      const action = body.action;
      if (action !== 'APPROVE' && action !== 'REJECT') {
        throw errors.validation('validation.required', { field: 'action' });
      }
      const remark = typeof body.remark === 'string' ? body.remark.trim() : '';
      if (action === 'REJECT' && !remark) {
        throw errors.validation('validation.required', { field: 'remark' });
      }
      if (action === 'APPROVE' && totalMismatch(r)) {
        throw errors.conflict('approval.err.totalMismatch');
      }
      const next = applyDecision(r, { action, userId: u.id, remark: remark || undefined, at: nowISO() });
      db.collection('funds').update(r.id, next);
      // Notify the next stage approvers, or the requester when finished (rejected: back to requester with the remark).
      if (next.status === 'PENDING') {
        const step = currentStep(next);
        if (step) {
          notify(db, usersWithRole(db, step.roleRequired), 'FUND_STAGE', 'notification.fund.pending', { number: next.number }, 'fund', next.id);
        }
      } else {
        notify(db, [next.requestedBy], 'FUND_RESULT', next.status === 'APPROVED' ? 'notification.fund.approved' : 'notification.fund.rejected', { number: next.number }, 'fund', next.id);
      }
      return withMeta(db, next, u);
    },
  },
];
