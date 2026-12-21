import { errors } from '@/core/api/errors';
import { P } from '@/core/permissions';
import { istDate, nowISO } from '@/core/utils/date';
import { availableQty, InsufficientStockError, issueFIFO } from '@/domain/rules';
import { IssueTarget, Item, StockLot } from '@/domain/models';
import { HoldingView, ItemHistoryEvent } from '@/domain/models/views';
import { MockDatabase } from '../db';
import { Route } from './types';
import { inScope, notify, num, paginate, str, usersWithPermission, year } from './util';

/** Lots of one item in one store, with qty > 0. */
export const lotsFor = (db: MockDatabase, itemId: string, storeId: string): StockLot[] => db.collection('lots').where(l => l.itemId === itemId && l.storeId === storeId && l.qty > 0);

/**
 * Consumes stock FIFO. Computes first, mutates after – so a failure leaves the DB unchanged.
 * @throws ApiError INSUFFICIENT_STOCK
 */
export function consumeStock(db: MockDatabase, itemId: string, storeId: string, qty: number) {
  let res;
  try {
    res = issueFIFO(lotsFor(db, itemId, storeId), qty);
  } catch (e) {
    if (e instanceof InsufficientStockError) {
      throw errors.insufficientStock({ available: e.available, requested: e.requested });
    }
    throw e;
  }
  for (const c of res.consumed) {
    const lot = db.collection('lots').get(c.lotId) as StockLot;
    const left = lot.qty - c.qty;
    if (left <= 0) {
      db.collection('lots').remove(lot.id);
    } else {
      db.collection('lots').update(lot.id, { qty: left });
    }
  }
  return res;
}

export function addStock(db: MockDatabase, itemId: string, storeId: string, qty: number, rate: number): void {
  if (qty > 0) {
    db.collection('lots').insert({ itemId, storeId, qty, rate, receivedAt: nowISO() });
  }
}

export function needItem(db: MockDatabase, id: unknown): Item {
  const it = db.collection('items').get(String(id ?? ''));
  if (!it) {
    throw errors.notFound('item');
  }
  return it;
}

export function checkStore(db: MockDatabase, storeId: unknown, scope: '*' | string[]): string {
  const id = str(storeId, 'storeId');
  if (!db.collection('stores').get(id)) {
    throw errors.notFound('store');
  }
  if (!inScope(scope, id)) {
    throw errors.forbidden('error.storeNotInScope');
  }
  return id;
}

function stockByStore(db: MockDatabase, itemId: string, scope: '*' | string[]) {
  return db.collection('stores').all().map(s => ({
    storeId: s.id, storeName: s.name, qty: availableQty(db.collection('lots').all(), itemId, s.id), inScope: inScope(scope, s.id),
    lots: lotsFor(db, itemId, s.id).sort((a, b) => a.receivedAt.localeCompare(b.receivedAt)),
  }));
}

/** Display name of an issue / return target. */
export const targetName = (db: MockDatabase, t: IssueTarget): string =>
  (t.type === 'EMPLOYEE' ? db.collection('employees').get(t.id)?.name : t.type === 'VEHICLE' ? db.collection('vehicles').get(t.id)?.name : db.collection('sites').get(t.id)?.name) ?? t.id;

/** What each employee / vehicle / site still holds: issued - returned (any condition). */
export function holdings(db: MockDatabase, itemId?: string): HoldingView[] {
  const map = new Map<string, HoldingView>();
  const key = (i: string, t: IssueTarget) => `${i}|${t.type}|${t.id}`;
  db.collection('issues').where(i => !itemId || i.itemId === itemId).sort((a, b) => a.date.localeCompare(b.date)).forEach(i => {
    const k = key(i.itemId, i.to);
    const cur = map.get(k);
    map.set(k, {
      itemId: i.itemId, itemName: db.collection('items').get(i.itemId)?.description ?? '', target: i.to, targetName: targetName(db, i.to), qty: (cur?.qty ?? 0) + i.qty, since: cur?.since ?? i.date,
      serialNo: i.serialNo, returnable: i.returnable ?? false, expectedReturnDate: i.expectedReturnDate ?? cur?.expectedReturnDate,
    });
  });
  db.collection('returns').where(r => !itemId || r.itemId === itemId).forEach(r => {
    const cur = map.get(key(r.itemId, r.from));
    if (cur) {
      cur.qty -= r.qty;
    }
  });
  return Array.from(map.values()).filter(h => h.qty > 0);
}

const userName = (db: MockDatabase, id: string): string => db.collection('users').get(id)?.name ?? id;

/** Item timeline: received, transferred, issued, returned, repaired, lost - who, where, when. */
function itemHistory(db: MockDatabase, itemId: string): ItemHistoryEvent[] {
  const ev: ItemHistoryEvent[] = [];
  const store = (id: string) => db.collection('stores').get(id)?.name ?? id;
  db.collection('grns').where(g => g.lines.some(l => l.itemId === itemId)).forEach(g => ev.push({ type: 'GRN', date: g.date, ref: g.number, qty: g.lines.find(l => l.itemId === itemId)?.receivedQty ?? 0, by: userName(db, g.receivedBy), where: store(g.storeId) }));
  db.collection('issues').where(i => i.itemId === itemId).forEach(i => ev.push({ type: 'ISSUE', date: i.date, ref: i.number, qty: i.qty, detail: targetName(db, i.to), by: userName(db, i.issuedBy), where: store(i.storeId) }));
  db.collection('returns').where(r => r.itemId === itemId).forEach(r => ev.push({ type: 'RETURN', date: r.date, ref: r.number, qty: r.qty, detail: r.condition, by: userName(db, r.returnedTo), where: store(r.storeId) }));
  db.collection('transfers').where(t => t.lines.some(l => l.itemId === itemId)).forEach(t => ev.push({
    type: 'TRANSFER', date: t.date, ref: t.number, qty: t.lines.find(l => l.itemId === itemId)?.qty ?? 0, detail: t.status, by: userName(db, t.requestedBy), where: `${store(t.fromStoreId)} → ${store(t.toStoreId)}`,
  }));
  db.collection('repairs').where(r => r.itemId === itemId).forEach(r => ev.push({ type: 'REPAIR', date: r.sentOn, ref: r.id, qty: 1, detail: r.status, by: r.reportedBy ? userName(db, r.reportedBy) : undefined }));
  db.collection('lostItems').where(l => l.itemId === itemId).forEach(l => ev.push({ type: 'LOST', date: l.date, ref: l.id, qty: 1, detail: l.reason, by: db.collection('employees').get(l.employeeId)?.name }));
  return ev.sort((a, b) => b.date.localeCompare(a.date));
}

const daysSince = (iso?: string): number | null => (iso ? Math.floor((Date.parse(nowISO()) - Date.parse(iso)) / 86_400_000) : null);

export const inventoryRoutes: Route[] = [
  {
    // Filters: category, storeId, lowStock, outOfStock, idle (> idleDays without movement). `available` = stock in my stores.
    method: 'GET', path: '/items', permissions: [P.INV_VIEW],
    handler: ({ db, me, query }) => {
      const u = me();
      const cfg = db.collection('config').get('app');
      const q = String(query.search ?? '').trim().toLowerCase();
      const lots = db.collection('lots').all();
      const storeId = typeof query.storeId === 'string' && query.storeId ? query.storeId : undefined;
      let items = db.collection('items').where(i => (!q || i.description.toLowerCase().includes(q) || i.code.toLowerCase().includes(q) || i.barcode.includes(q)) && (!query.category || i.category === query.category))
        .map(i => {
          const mine = lots.filter(l => l.itemId === i.id && (storeId ? l.storeId === storeId : inScope(u.scope.storeIds, l.storeId))).reduce((s, l) => s + l.qty, 0);
          const last = itemHistory(db, i.id)[0]?.date;
          return { ...i, totalStock: lots.filter(l => l.itemId === i.id).reduce((s, l) => s + l.qty, 0), available: mine, idleDays: daysSince(last) };
        });
      if (query.lowStock === 'true' || query.lowStock === true) {
        items = items.filter(i => i.available > 0 && i.available <= (cfg?.inventory.lowStockQty ?? 3));
      }
      if (query.outOfStock === 'true' || query.outOfStock === true) {
        items = items.filter(i => i.available === 0);
      }
      if (query.idle === 'true' || query.idle === true) {
        items = items.filter(i => i.available > 0 && (i.idleDays === null || i.idleDays > (cfg?.inventory.idleDays ?? 90)));
      }
      return paginate(items, query);
    },
  },
  {
    method: 'GET', path: '/items/by-barcode/:code', permissions: [P.INV_VIEW],
    handler: ({ db, me, params }) => {
      const it = db.collection('items').where(i => i.barcode === params.code || i.code === params.code || i.assetCode === params.code)[0];
      if (!it) {
        throw errors.notFound('item');
      }
      const inTransit = db.collection('transfers').where(t => t.status === 'IN_TRANSIT' || t.status === 'DISPATCHED').reduce((s, t) => s + (t.lines.find(l => l.itemId === it.id)?.qty ?? 0), 0);
      return { item: it, stock: stockByStore(db, it.id, me().scope.storeIds), history: itemHistory(db, it.id), inTransit, holders: holdings(db, it.id) };
    },
  },
  {
    method: 'GET', path: '/items/:id/stock', permissions: [P.INV_VIEW],
    handler: ({ db, me, params }) => stockByStore(db, needItem(db, params.id).id, me().scope.storeIds),
  },
  { method: 'GET', path: '/items/:id/history', permissions: [P.INV_VIEW], handler: ({ db, params }) => itemHistory(db, needItem(db, params.id).id) },
  { method: 'GET', path: '/holdings', permissions: [P.INV_VIEW], handler: ({ db, query }) => holdings(db, typeof query.itemId === 'string' ? query.itemId : undefined) },
  {
    method: 'GET', path: '/purchase-requests', permissions: [P.INV_VIEW],
    handler: ({ db, me }) => {
      const u = me();
      return db.collection('purchaseRequests').where(r => inScope(u.scope.storeIds, r.storeId) || r.requestedBy === u.id)
        .sort((a, b) => b.date.localeCompare(a.date)).map(r => ({ ...r, itemName: db.collection('items').get(r.itemId)?.description ?? '' }));
    },
  },
  {
    // Stock is checked in ALL locations first: if another store can supply it, a transfer is suggested (409 unless confirmed with a reason).
    method: 'POST', path: '/purchase-requests', permissions: [P.INV_PURCHASE_REQ],
    handler: ({ db, me, body }) => {
      const u = me();
      const item = needItem(db, body.itemId);
      const qty = num(body.qty, 'qty', 1);
      const defaultStore = u.scope.storeIds === '*' ? 'st-main' : u.scope.storeIds[0];
      const storeId = str(body.storeId ?? defaultStore, 'storeId');
      const reason = str(body.reason, 'reason');
      const siteId = str(body.siteId, 'siteId');
      const requiredDate = str(body.requiredDate, 'requiredDate');
      if (istDate(requiredDate) < istDate(nowISO())) {
        throw errors.validation('error.pastDate');
      }
      const priority = body.priority === 'LOW' || body.priority === 'URGENT' ? body.priority : 'NORMAL';
      const elsewhere = stockByStore(db, item.id, '*').filter(s => s.storeId !== storeId && s.qty >= qty).map(s => ({ storeId: s.storeId, storeName: s.storeName, qty: s.qty }));
      if (elsewhere.length && body.confirmNoTransfer !== true) {
        throw errors.conflict('error.stockExists', { locations: elsewhere });
      }
      const r = db.collection('purchaseRequests').insert({
        number: db.nextNumber('PR', year()), date: nowISO(), itemId: item.id, qty, reason, siteId, storeId, requiredDate, status: 'PENDING', requestedBy: u.id, priority,
      });
      notify(db, usersWithPermission(db, P.PURCHASE_APPROVE), 'PURCHASE_REQ', 'notification.purchase.pending', { number: r.number, item: item.description }, 'purchaseRequest', r.id);
      return r;
    },
  },
  {
    method: 'GET', path: '/purchase-orders', permissions: [P.INV_GRN, P.INV_VIEW],
    handler: ({ db, me, query }) => {
      const u = me();
      return db.collection('purchaseOrders').where(p => (!query.status || p.status === query.status) && (!query.storeId || p.storeId === query.storeId) && inScope(u.scope.storeIds, p.storeId))
        .sort((a, b) => b.date.localeCompare(a.date)).map(p => ({ ...p, vendorName: db.collection('vendors').get(p.vendorId)?.name ?? '' }));
    },
  },
  {
    method: 'GET', path: '/purchase-orders/:id', permissions: [P.INV_GRN, P.INV_VIEW],
    handler: ({ db, params }) => {
      const p = db.collection('purchaseOrders').get(params.id);
      if (!p) {
        throw errors.notFound('purchase order');
      }
      return { ...p, vendorName: db.collection('vendors').get(p.vendorId)?.name ?? '', lines: p.lines.map(l => ({ ...l, item: db.collection('items').get(l.itemId) ?? null, pendingQty: l.qty - l.receivedQty })) };
    },
  },
];
