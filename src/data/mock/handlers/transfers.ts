import dayjs from 'dayjs';
import { errors } from '@/core/api/errors';
import { P } from '@/core/permissions';
import { nowISO } from '@/core/utils/date';
import { Photo, StockTransfer, TransferLine } from '@/domain/models';
import { availableQty, canTransfer, daysOverdue, inventoryNeedsEway, TransferAction } from '@/domain/rules';
import { MockDatabase } from '../db';
import { addStock, consumeStock } from './inventory';
import { Ctx, Route } from './types';

import { inScope, notify, num, str, usersWithPermission, year } from './util';

const nameOf = (db: MockDatabase, id?: string): string | undefined => (id ? db.collection('users').get(id)?.name : undefined);

export const transferMeta = (db: MockDatabase, t: StockTransfer) => ({
  ...t, fromStoreName: db.collection('stores').get(t.fromStoreId)?.name ?? '', toStoreName: db.collection('stores').get(t.toStoreId)?.name ?? '',
  lines: t.lines.map(l => {
    const it = db.collection('items').get(l.itemId);
    return { ...l, itemName: it?.description ?? '', hsn: it?.hsn ?? '', unit: it?.unit ?? '', rate: it?.rate ?? 0 };
  }),
  gatePass: t.gatePassId ? db.collection('gatePasses').get(t.gatePassId) ?? null : null,
  returnOverdue: t.returnable && !!t.returnDueDate && t.status === 'COMPLETED' && daysOverdue(t.returnDueDate, nowISO()) > 0,
  requestedByName: nameOf(db, t.requestedBy) ?? '', approvedByName: nameOf(db, t.approvedBy),
});

function load(db: MockDatabase, id: string): StockTransfer {
  const t = db.collection('transfers').get(id);
  if (!t) {
    throw errors.notFound('transfer');
  }
  return t;
}

/** Status machine guard: any move that is not in domain/rules/transfer.ts -> CONFLICT. */
function need(t: StockTransfer, action: TransferAction): void {
  if (!canTransfer(t.status, action)) {
    throw errors.conflict('error.invalidStatus');
  }
}
const isPhoto = (p: unknown): p is Photo => !!p && typeof p === 'object' && typeof (p as Photo).uri === 'string' && !!(p as Photo).uri;

function decide({ db, me, params, body }: Ctx, action: 'APPROVE' | 'REJECT') {
  const t = load(db, params.id);
  need(t, action);
  const remark = typeof body.remark === 'string' ? body.remark.trim() : '';
  if (action === 'REJECT' && !remark) {
    throw errors.validation('validation.required', { field: 'remark' });
  }
  // The office normally enters the e-way bill on the web; the mock generates it at approval when the value needs one.
  const ewayBillNo = action === 'APPROVE' && t.ewayRequired && !t.ewayBillNo ? `29${String(Date.now()).slice(-10)}` : t.ewayBillNo;
  const upd = db.collection('transfers').update(t.id, { status: action === 'APPROVE' ? 'APPROVED' : 'REJECTED', remark: remark || t.remark, approvedBy: me().id, ewayBillNo });
  notify(db, [t.requestedBy], 'TRANSFER', action === 'APPROVE' ? 'notification.transfer.approved' : 'notification.transfer.rejected', { number: t.number }, 'transfer', t.id);
  if (action === 'APPROVE') {
    notify(db, usersWithPermission(db, P.TRANSFER_DISPATCH), 'TRANSFER', 'notification.transfer.toDispatch', { number: t.number }, 'transfer', t.id);
  }
  return transferMeta(db, upd);
}

export const transferRoutes: Route[] = [
  {
    method: 'GET', path: '/transfers', permissions: [P.INV_VIEW, P.TRANSFER_REQUEST, P.TRANSFER_APPROVE],
    handler: ({ db, me, query }) => {
      const u = me();
      const all = u.scope.storeIds === '*' || u.permissions.includes(P.TRANSFER_APPROVE);
      return db.collection('transfers')
        .where(t => (all || inScope(u.scope.storeIds, t.fromStoreId) || inScope(u.scope.storeIds, t.toStoreId) || t.requestedBy === u.id) && (!query.status || t.status === query.status))
        .sort((a, b) => b.date.localeCompare(a.date)).map(t => transferMeta(db, t));
    },
  },
  {
    // Value is computed here (qty x item rate); ewayRequired comes from AppConfig. Stock must exist in the from-location.
    method: 'POST', path: '/transfers', permissions: [P.TRANSFER_REQUEST],
    handler: ({ db, me, body }) => {
      const u = me();
      const fromStoreId = str(body.fromStoreId, 'fromStoreId');
      const toStoreId = str(body.toStoreId, 'toStoreId');
      if (fromStoreId === toStoreId || !db.collection('stores').get(fromStoreId) || !db.collection('stores').get(toStoreId)) {
        throw errors.validation('error.invalidStores');
      }
      if (!inScope(u.scope.storeIds, fromStoreId) && !inScope(u.scope.storeIds, toStoreId)) {
        throw errors.forbidden('error.storeNotInScope');
      }
      const lines = ((body.lines as TransferLine[] | undefined) ?? []).map(l => ({ itemId: l.itemId, qty: l.qty }));
      if (!lines.length) {
        throw errors.validation('validation.required', { field: 'lines' });
      }
      let value = 0;
      for (const l of lines) {
        const it = db.collection('items').get(l.itemId);
        if (!it) {
          throw errors.notFound('item');
        }
        const qty = num(l.qty, 'qty', 1);
        const available = availableQty(db.collection('lots').all(), l.itemId, fromStoreId);
        if (qty > available) {
          throw errors.insufficientStock({ available, requested: qty });
        }
        value += qty * it.rate;
      }
      const cfg = db.collection('config').get('app');
      const returnable = body.returnable === true;
      if (returnable && typeof body.returnDueDate !== 'string') {
        throw errors.validation('validation.required', { field: 'returnDueDate' });
      }
      const t = db.collection('transfers').insert({
        number: db.nextNumber('TR', year()), date: nowISO(), fromStoreId, toStoreId, lines, value, status: 'REQUESTED', returnable,
        returnDueDate: returnable ? String(body.returnDueDate) : undefined, ewayRequired: cfg ? inventoryNeedsEway(value, cfg.eway) : false, requestedBy: u.id,
        remark: typeof body.remark === 'string' ? body.remark : undefined, reason: typeof body.reason === 'string' ? body.reason : undefined,
        transporter: typeof body.transporter === 'string' ? body.transporter : undefined, vehicleNo: typeof body.vehicleNo === 'string' ? body.vehicleNo : undefined,
      });
      notify(db, usersWithPermission(db, P.TRANSFER_APPROVE), 'TRANSFER', 'notification.transfer.pending', { number: t.number }, 'transfer', t.id);
      return transferMeta(db, t);
    },
  },
  { method: 'GET', path: '/transfers/:id', permissions: [P.INV_VIEW, P.TRANSFER_REQUEST, P.TRANSFER_APPROVE], handler: ({ db, params }) => transferMeta(db, load(db, params.id)) },
  { method: 'POST', path: '/transfers/:id/approve', permissions: [P.TRANSFER_APPROVE], handler: c => decide(c, 'APPROVE') },
  { method: 'POST', path: '/transfers/:id/reject', permissions: [P.TRANSFER_APPROVE], handler: c => decide(c, 'REJECT') },
  {
    // Dispatch: APPROVED only; needs the loaded-goods photo and (above the limit) the e-way bill number. Stock leaves FIFO; gate pass valid 1 day.
    method: 'POST', path: '/transfers/:id/dispatch', permissions: [P.TRANSFER_DISPATCH],
    handler: ({ db, me, params, body }) => {
      const u = me();
      const t = load(db, params.id);
      need(t, 'DISPATCH');
      if (!inScope(u.scope.storeIds, t.fromStoreId)) {
        throw errors.forbidden('error.storeNotInScope');
      }
      if (!isPhoto(body.photo)) {
        throw errors.validation('validation.photoRequired');
      }
      const eway = typeof body.ewayBillNo === 'string' && body.ewayBillNo.trim() ? body.ewayBillNo.trim() : t.ewayBillNo;
      if (t.ewayRequired && !eway) {
        throw errors.validation('error.ewayRequired'); // no gate pass without it
      }
      const lots = db.collection('lots').all();
      for (const l of t.lines) {
        const available = availableQty(lots, l.itemId, t.fromStoreId);
        if (l.qty > available) {
          throw errors.insufficientStock({ available, requested: l.qty });
        }
      }
      t.lines.forEach(l => consumeStock(db, l.itemId, t.fromStoreId, l.qty));
      const cfg = db.collection('config').get('app');
      const issuedAt = nowISO();
      const gp = db.collection('gatePasses').insert({
        number: db.nextNumber('GP', year()), transferId: t.id, issuedAt, validUntil: dayjs(issuedAt).add(cfg?.gatePassValidityHours ?? 24, 'hour').toISOString(), ewayBillNo: eway,
      });
      const upd = db.collection('transfers').update(t.id, {
        status: 'IN_TRANSIT', gatePassId: gp.id, ewayBillNo: eway, dispatchPhoto: { ...body.photo, serverReceivedAt: nowISO() },
        transporter: typeof body.transporter === 'string' ? body.transporter : t.transporter, vehicleNo: typeof body.vehicleNo === 'string' ? body.vehicleNo : t.vehicleNo,
      });
      notify(db, [t.requestedBy, ...usersWithPermission(db, P.TRANSFER_RECEIVE)], 'TRANSFER', 'notification.transfer.dispatched', { number: t.number }, 'transfer', t.id);
      return transferMeta(db, upd);
    },
  },
  {
    // Receiver: per-line received / damaged (short = ordered - received). Short or damaged needs a photo and creates a discrepancy + notifications.
    method: 'POST', path: '/transfers/:id/receive', permissions: [P.TRANSFER_RECEIVE],
    handler: ({ db, me, params, body }) => {
      const u = me();
      const t = load(db, params.id);
      need(t, 'RECEIVE');
      if (!inScope(u.scope.storeIds, t.toStoreId)) {
        throw errors.forbidden('error.storeNotInScope');
      }
      const given = (body.lines as TransferLine[] | undefined) ?? t.lines.map(l => ({ ...l, receivedQty: l.qty }));
      const discrepancy: NonNullable<StockTransfer['discrepancy']> = [];
      const lines = t.lines.map(l => {
        const g = given.find(x => x.itemId === l.itemId);
        const received = g?.receivedQty ?? l.qty;
        const damaged = g?.damagedQty ?? 0;
        if (received < 0 || damaged < 0 || damaged > received || received > l.qty) {
          throw errors.validation('validation.number');
        }
        const short = l.qty - received;
        if (short > 0 || damaged > 0) {
          discrepancy.push({ itemId: l.itemId, shortQty: short, damagedQty: damaged });
        }
        return { ...l, receivedQty: received, damagedQty: damaged, shortQty: short };
      });
      if (discrepancy.length && !isPhoto(body.photo)) {
        throw errors.validation('validation.photoRequired');
      }
      lines.forEach(l => {
        addStock(db, l.itemId, t.toStoreId, (l.receivedQty ?? 0) - (l.damagedQty ?? 0), db.collection('items').get(l.itemId)?.rate ?? 0);
        if ((l.damagedQty ?? 0) > 0) {
          db.collection('repairs').insert({ itemId: l.itemId, sentOn: nowISO(), status: 'SENT', problem: 'Damaged in transfer', reportedBy: u.id });
        }
      });
      const upd = db.collection('transfers').update(t.id, {
        lines, status: 'COMPLETED', discrepancy: discrepancy.length ? discrepancy : undefined, receivePhoto: isPhoto(body.photo) ? { ...body.photo, serverReceivedAt: nowISO() } : undefined,
        receiveRemark: typeof body.remark === 'string' ? body.remark : undefined,
      });
      if (discrepancy.length) {
        const approver = t.approvedBy ? [t.approvedBy] : [];
        notify(db, [t.requestedBy, ...approver, ...usersWithPermission(db, P.TRANSFER_DISPATCH)], 'TRANSFER', 'notification.transfer.discrepancy', { number: t.number }, 'transfer', t.id);
      }
      return transferMeta(db, upd);
    },
  },
];
