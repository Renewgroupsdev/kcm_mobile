import { P } from '@/core/permissions';
import { PurchaseRequest, StockTransfer, User, WorkflowDefinition } from '@/domain/models';
import { ApprovalItem } from '@/domain/models/views';
import { MockDatabase } from '../db';

const stage = (db: MockDatabase, wfId: string, state: ApprovalItem['stages'][number]['state']): ApprovalItem['stages'] => {
  const wf = db.collection('workflows').get(wfId) as WorkflowDefinition | undefined;
  return [{ labelKey: wf?.stages[0].labelKey ?? 'approval.stage.stores', state }];
};

/** Purchase request as a row of the generic approval inbox (workflow PURCHASE_REQUEST). */
export function purchaseApprovalItem(db: MockDatabase, r: PurchaseRequest, u: User): ApprovalItem {
  const item = db.collection('items').get(r.itemId);
  const state = r.status === 'PENDING' ? 'current' : r.status === 'REJECTED' ? 'rejected' : 'approved';
  return {
    kind: 'PURCHASE', id: r.id, number: r.number, date: r.date, siteName: db.collection('sites').get(r.siteId)?.name ?? '', department: item?.description,
    priority: r.priority === 'URGENT' ? 'URGENT' : 'NORMAL', total: (item?.rate ?? 0) * r.qty, status: r.status, requestedByName: db.collection('users').get(r.requestedBy)?.name ?? '',
    stages: stage(db, 'PURCHASE_REQUEST', state), canApprove: u.permissions.includes(P.PURCHASE_APPROVE) && r.status === 'PENDING', waitingSince: r.date, decidedByMe: r.decidedBy === u.id,
  };
}

/** Stock transfer as a row of the generic approval inbox (workflow STOCK_TRANSFER). */
export function transferApprovalItem(db: MockDatabase, t: StockTransfer, u: User): ApprovalItem {
  const state = t.status === 'REQUESTED' ? 'current' : t.status === 'REJECTED' ? 'rejected' : 'approved';
  return {
    kind: 'TRANSFER', id: t.id, number: t.number, date: t.date, siteName: `${db.collection('stores').get(t.fromStoreId)?.name ?? ''} → ${db.collection('stores').get(t.toStoreId)?.name ?? ''}`,
    priority: 'NORMAL', total: t.value, status: t.status, requestedByName: db.collection('users').get(t.requestedBy)?.name ?? '', stages: stage(db, 'STOCK_TRANSFER', state),
    canApprove: u.permissions.includes(P.TRANSFER_APPROVE) && t.status === 'REQUESTED', waitingSince: t.date, decidedByMe: t.approvedBy === u.id,
  };
}
