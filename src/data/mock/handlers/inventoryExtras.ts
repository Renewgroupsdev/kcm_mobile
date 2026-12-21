import { errors } from '@/core/api/errors';
import { P } from '@/core/permissions';
import { nowISO } from '@/core/utils/date';
import { daysOverdue, gatePassState } from '@/domain/rules';
import { ReturnableView } from '@/domain/models/views';
import { MockDatabase } from '../db';
import { holdings } from './inventory';
import { transferMeta } from './transfers';
import { Route } from './types';
import { notify, str } from './util';

function gatePassView(db: MockDatabase, g: { id: string; transferId: string; validUntil: string }) {
  const t = db.collection('transfers').get(g.transferId);
  if (!t) {
    throw errors.notFound('transfer');
  }
  return { ...db.collection('gatePasses').get(g.id), expired: gatePassState(g.validUntil, nowISO()).expired, transfer: transferMeta(db, t) };
}

const GP_PERMS = [P.INV_VIEW, P.TRANSFER_DISPATCH, P.TRANSFER_RECEIVE];

/** Returnable items past their expected date: issued tools (holdings) + returnable transfers not returned. */
export function returnables(db: MockDatabase, onlyOverdue: boolean): ReturnableView[] {
  const now = nowISO();
  const out: ReturnableView[] = [];
  holdings(db).filter(h => h.returnable && h.expectedReturnDate).forEach(h => out.push({
    kind: 'HOLDING', id: `${h.itemId}|${h.target.type}|${h.target.id}`, itemId: h.itemId, itemName: h.itemName, qty: h.qty, holder: h.targetName, expectedDate: h.expectedReturnDate as string,
    daysOverdue: daysOverdue(h.expectedReturnDate as string, now), phone: h.target.type === 'EMPLOYEE' ? db.collection('employees').get(h.target.id)?.phone : undefined,
  }));
  db.collection('transfers').where(t => t.returnable && t.status === 'COMPLETED' && !!t.returnDueDate).forEach(t => t.lines.forEach(l => out.push({
    kind: 'TRANSFER', id: `${t.id}|${l.itemId}`, itemId: l.itemId, itemName: db.collection('items').get(l.itemId)?.description ?? '', qty: l.receivedQty ?? l.qty,
    holder: db.collection('stores').get(t.toStoreId)?.name ?? '', expectedDate: t.returnDueDate as string, daysOverdue: daysOverdue(t.returnDueDate as string, now),
  })));
  return out.filter(r => !onlyOverdue || r.daysOverdue > 0).sort((a, b) => b.daysOverdue - a.daysOverdue);
}

export const inventoryExtraRoutes: Route[] = [
  {
    // QR on the gate pass holds the GP id (or number); any logged-in storekeeper can scan it at the gate.
    method: 'GET', path: '/gate-passes/by-qr/:code', permissions: GP_PERMS,
    handler: ({ db, params }) => {
      const g = db.collection('gatePasses').where(x => x.id === params.code || x.number === params.code)[0];
      if (!g) {
        throw errors.notFound('gate pass');
      }
      return gatePassView(db, g);
    },
  },
  {
    method: 'GET', path: '/gate-passes/:id', permissions: GP_PERMS,
    handler: ({ db, params }) => {
      const g = db.collection('gatePasses').get(params.id);
      if (!g) {
        throw errors.notFound('gate pass');
      }
      return gatePassView(db, g);
    },
  },
  { method: 'GET', path: '/returnables', permissions: [P.INV_VIEW, P.TRANSFER_RECEIVE], handler: ({ db, query }) => returnables(db, query.overdue === 'true' || query.overdue === true) },
  {
    method: 'GET', path: '/repairs', permissions: [P.INV_REPAIR, P.INV_VIEW],
    handler: ({ db, query }) => db.collection('repairs').where(r => !query.status || r.status === query.status).sort((a, b) => b.sentOn.localeCompare(a.sentOn)).map(r => ({
      ...r, itemName: db.collection('items').get(r.itemId)?.description ?? '', vendorName: r.vendorId ? db.collection('vendors').get(r.vendorId)?.name : undefined,
      reportedByName: r.reportedBy ? db.collection('users').get(r.reportedBy)?.name : undefined, approvedByName: r.approvedBy ? db.collection('users').get(r.approvedBy)?.name : undefined,
    })),
  },
  {
    method: 'POST', path: '/repairs/:id/received', permissions: [P.INV_REPAIR],
    handler: ({ db, params, body }) => {
      const r = db.collection('repairs').get(params.id);
      if (!r) {
        throw errors.notFound('repair');
      }
      if (r.status !== 'SENT') {
        throw errors.conflict('error.invalidStatus');
      }
      if (body.status !== 'RECEIVED_BACK' && body.status !== 'REPLACED') {
        throw errors.validation('validation.required', { field: 'status' });
      }
      const text = (k: string) => (typeof body[k] === 'string' && (body[k] as string).trim() ? (body[k] as string).trim() : undefined);
      if (body.status === 'REPLACED' && (!text('oldPartNo') || !text('newPartNo'))) {
        throw errors.validation('validation.required', { field: 'oldPartNo/newPartNo' });
      }
      const item = db.collection('items').get(r.itemId);
      if (item?.category === 'ELECTRICAL' && item.description.toLowerCase().includes('battery') && body.status === 'REPLACED' && !text('batterySerial')) {
        throw errors.validation('validation.required', { field: 'batterySerial' });
      }
      return db.collection('repairs').update(r.id, {
        status: body.status, oldPartNo: text('oldPartNo'), newPartNo: text('newPartNo'), warrantyClaim: text('warrantyClaim'), batterySerial: text('batterySerial'), receivedOn: nowISO(),
      });
    },
  },
  {
    method: 'POST', path: '/lost-items', permissions: [P.INV_RETURN, P.INV_REPAIR],
    handler: ({ db, body }) => {
      const item = db.collection('items').get(str(body.itemId, 'itemId'));
      if (!item) {
        throw errors.notFound('item');
      }
      return db.collection('lostItems').insert({
        itemId: item.id, employeeId: str(body.employeeId, 'employeeId'), date: nowISO(), reason: str(body.reason, 'reason'), chargeToEmployee: typeof body.chargeToEmployee === 'number' ? body.chargeToEmployee : item.rate,
      });
    },
  },
  {
    method: 'POST', path: '/purchase-requests/:id/decision', permissions: [P.PURCHASE_APPROVE],
    handler: ({ db, me, params, body }) => {
      const r = db.collection('purchaseRequests').get(params.id);
      if (!r) {
        throw errors.notFound('purchase request');
      }
      if (r.status !== 'PENDING') {
        throw errors.conflict('error.immutable');
      }
      if (body.action !== 'APPROVE' && body.action !== 'REJECT') {
        throw errors.validation('validation.required', { field: 'action' });
      }
      const remark = typeof body.remark === 'string' ? body.remark.trim() : '';
      if (body.action === 'REJECT' && !remark) {
        throw errors.validation('validation.required', { field: 'remark' });
      }
      const upd = db.collection('purchaseRequests').update(r.id, { status: body.action === 'APPROVE' ? 'APPROVED' : 'REJECTED', decidedBy: me().id, decisionRemark: remark || undefined });
      notify(db, [r.requestedBy], 'PURCHASE_REQ', body.action === 'APPROVE' ? 'notification.purchase.approved' : 'notification.purchase.rejected', { number: r.number, item: db.collection('items').get(r.itemId)?.description ?? '' }, 'purchaseRequest', r.id);
      return upd;
    },
  },
  {
    method: 'POST', path: '/purchase-orders/:id/decision', permissions: [P.PURCHASE_APPROVE],
    handler: ({ db, params, body }) => {
      const po = db.collection('purchaseOrders').get(params.id);
      if (!po) {
        throw errors.notFound('purchase order');
      }
      if (po.approval && po.approval !== 'PENDING') {
        throw errors.conflict('error.immutable');
      }
      if (body.action !== 'APPROVE' && body.action !== 'REJECT') {
        throw errors.validation('validation.required', { field: 'action' });
      }
      if (body.action === 'REJECT' && !(typeof body.remark === 'string' && body.remark.trim())) {
        throw errors.validation('validation.required', { field: 'remark' });
      }
      return db.collection('purchaseOrders').update(po.id, { approval: body.action === 'APPROVE' ? 'APPROVED' : 'REJECTED' });
    },
  },
];
