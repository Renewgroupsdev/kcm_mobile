import { errors } from '@/core/api/errors';
import { P } from '@/core/permissions';
import { nowISO } from '@/core/utils/date';
import { GrnLine, IssueTarget, Photo, PoLine } from '@/domain/models';
import { inventoryNeedsEway } from '@/domain/rules';
import { MockDatabase } from '../db';
import { addStock, checkStore, consumeStock, holdings, needItem } from './inventory';
import { Route } from './types';
import { num, str, year } from './util';

const target = (db: MockDatabase, t: unknown): IssueTarget => {
  const x = t as IssueTarget | undefined;
  const ok = x && ((x.type === 'EMPLOYEE' && db.collection('employees').get(x.id)) || (x.type === 'VEHICLE' && db.collection('vehicles').get(x.id)) || (x.type === 'SITE' && db.collection('sites').get(x.id)));
  if (!ok || !x) {
    throw errors.validation('validation.required', { field: 'to' });
  }
  return { type: x.type, id: x.id };
};
const isPhoto = (p: unknown): p is Photo => !!p && typeof p === 'object' && typeof (p as Photo).uri === 'string' && !!(p as Photo).uri;

/** Every serial number already in stock history (items + previous goods receipts). */
const knownSerials = (db: MockDatabase): Set<string> => {
  const s = new Set<string>();
  db.collection('items').all().forEach(i => i.serialNo && s.add(i.serialNo));
  db.collection('grns').all().forEach(g => g.lines.forEach(l => (l.serials ?? []).forEach(x => s.add(x))));
  return s;
};

export const inventoryOpsRoutes: Route[] = [
  {
    // FIFO issue (oldest lot first). Slip no. IS/2026/0101. Storekeeper only (inventory.issue); photo is mandatory.
    method: 'POST', path: '/stock/issues', permissions: [P.INV_ISSUE],
    handler: ({ db, me, body }) => {
      const u = me();
      const item = needItem(db, body.itemId);
      const storeId = checkStore(db, body.storeId, u.scope.storeIds);
      const qty = num(body.qty, 'qty', 1);
      if (!Number.isInteger(qty) && item.unit !== 'L' && item.unit !== 'MTR') {
        throw errors.validation('validation.number', { field: 'qty' });
      }
      const to = target(db, body.to);
      if (!isPhoto(body.photo)) {
        throw errors.validation('validation.photoRequired');
      }
      const returnable = typeof body.returnable === 'boolean' ? body.returnable : item.category === 'TOOLS';
      const res = consumeStock(db, item.id, storeId, qty);
      return db.collection('issues').insert({
        number: db.nextNumber('IS', year()), date: nowISO(), itemId: item.id, storeId, qty, to, photo: { ...(body.photo as Photo), serverReceivedAt: nowISO() }, cost: res.cost, consumed: res.consumed, issuedBy: u.id,
        serialNo: item.serialNo, purpose: typeof body.purpose === 'string' ? body.purpose : undefined, returnable, expectedReturnDate: returnable && typeof body.expectedReturnDate === 'string' ? body.expectedReturnDate : undefined,
      });
    },
  },
  {
    // OK -> stock back (at the original FIFO cost). DAMAGED -> repair record (photo + problem). LOST -> lost record with the charge note.
    method: 'POST', path: '/stock/returns', permissions: [P.INV_RETURN],
    handler: ({ db, me, body }) => {
      const u = me();
      const item = needItem(db, body.itemId);
      const storeId = checkStore(db, body.storeId, u.scope.storeIds);
      const qty = num(body.qty, 'qty', 1);
      const from = target(db, body.from);
      const condition = body.condition;
      if (condition !== 'OK' && condition !== 'DAMAGED' && condition !== 'LOST') {
        throw errors.validation('validation.required', { field: 'condition' });
      }
      const held = holdings(db, item.id).find(h => h.target.type === from.type && h.target.id === from.id)?.qty ?? 0;
      if (qty > held) {
        throw errors.validation('error.returnMoreThanHeld', { held });
      }
      const remark = typeof body.remark === 'string' ? body.remark.trim() : '';
      if (condition !== 'OK' && !remark) {
        throw errors.validation('validation.required', { field: 'remark' });
      }
      const photo = isPhoto(body.photo) ? { ...body.photo, serverReceivedAt: nowISO() } : undefined;
      if (condition === 'DAMAGED' && !photo) {
        throw errors.validation('validation.photoRequired');
      }
      if (condition === 'OK') {
        const past = db.collection('issues').where(i => i.itemId === item.id && i.to.type === from.type && i.to.id === from.id).sort((a, b) => a.date.localeCompare(b.date))[0];
        addStock(db, item.id, storeId, qty, past?.consumed[0]?.rate ?? item.rate);
      } else if (condition === 'DAMAGED') {
        db.collection('repairs').insert({ itemId: item.id, serialNo: item.serialNo, sentOn: nowISO(), status: 'SENT', problem: remark, photo, reportedBy: u.id });
      } else {
        db.collection('lostItems').insert({ itemId: item.id, employeeId: from.type === 'EMPLOYEE' ? from.id : '', date: nowISO(), reason: remark, chargeToEmployee: from.type === 'EMPLOYEE' ? qty * item.rate : 0, reportedBy: u.id });
      }
      return db.collection('returns').insert({ number: db.nextNumber('RET', year()), date: nowISO(), itemId: item.id, storeId, qty, from, condition, remark: remark || undefined, returnedTo: u.id, photo });
    },
  },
  {
    method: 'POST', path: '/diesel-issues', permissions: [P.INV_DIESEL],
    handler: ({ db, me, body }) => {
      const u = me();
      const vehicleId = str(body.vehicleId, 'vehicleId');
      const vehicle = db.collection('vehicles').get(vehicleId);
      if (!vehicle) {
        throw errors.notFound('vehicle');
      }
      const storeId = checkStore(db, body.storeId, u.scope.storeIds);
      const litres = num(body.litres, 'litres', 1);
      if (litres > vehicle.tankCapacityL) {
        throw errors.validation('error.exceedsTank', { capacity: vehicle.tankCapacityL });
      }
      const diesel = db.collection('items').where(i => i.code === 'DIESEL')[0];
      const res = consumeStock(db, diesel.id, storeId, litres);
      return db.collection('dieselIssues').insert({
        vehicleId, litres, storeId, date: nowISO(), issuedBy: u.id, amount: res.cost,
        engineHours: typeof body.engineHours === 'number' ? body.engineHours : undefined, meterPhoto: isPhoto(body.meterPhoto) ? body.meterPhoto : undefined,
      });
    },
  },
  {
    // PO stays open until every line is received. Damaged qty is received but not stocked; short qty is not received.
    method: 'POST', path: '/goods-receipts', permissions: [P.INV_GRN],
    handler: ({ db, me, body }) => {
      const u = me();
      const po = db.collection('purchaseOrders').get(str(body.poId, 'poId'));
      if (!po) {
        throw errors.notFound('purchase order');
      }
      if (po.status === 'CLOSED') {
        throw errors.conflict('error.poClosed');
      }
      checkStore(db, po.storeId, u.scope.storeIds);
      const cfg = db.collection('config').get('app');
      const lines = (body.lines as GrnLine[] | undefined) ?? [];
      const photos = ((body.photos as Photo[] | undefined) ?? []).filter(isPhoto);
      if (!lines.length || !photos.length) {
        throw errors.validation('validation.photoRequired');
      }
      const value = po.lines.reduce((s, l) => s + l.qty * l.rate, 0);
      const supplierEwayNo = typeof body.supplierEwayNo === 'string' ? body.supplierEwayNo.trim() : '';
      if (cfg && inventoryNeedsEway(value, cfg.eway) && !supplierEwayNo) {
        throw errors.validation('error.supplierEwayRequired');
      }
      const serials = knownSerials(db);
      const batch = new Set<string>();
      const next: PoLine[] = po.lines.map(l => ({ ...l }));
      const damaged: { itemId: string; qty: number }[] = [];
      for (const gl of lines) {
        const l = next.find(x => x.itemId === gl.itemId);
        if (!l) {
          throw errors.validation('error.itemNotInPo', { itemId: gl.itemId });
        }
        const { receivedQty: r, damagedQty: d, shortQty: s, freeQty: f } = gl;
        if ([r, d, s, f].some(v => typeof v !== 'number' || v < 0) || d > r) {
          throw errors.validation('validation.number');
        }
        if (r + s > l.qty - l.receivedQty) {
          throw errors.validation('error.overReceipt', { itemId: l.itemId, pending: l.qty - l.receivedQty });
        }
        if (needItem(db, l.itemId).isSerialized) {
          const list = (gl.serials ?? []).map(x => String(x).trim()).filter(Boolean);
          if (list.length !== r - d) {
            throw errors.validation('error.serialCount', { expected: r - d });
          }
          for (const sn of list) {
            if (serials.has(sn) || batch.has(sn)) {
              throw errors.validation('error.duplicateSerial', { serial: sn });
            }
            batch.add(sn);
          }
        }
        if (d > 0) {
          damaged.push({ itemId: l.itemId, qty: d });
        }
        l.receivedQty += r;
        addStock(db, l.itemId, po.storeId, r - d, l.rate);
        addStock(db, l.itemId, po.storeId, f, 0);
      }
      const status = next.every(l => l.receivedQty >= l.qty) ? 'CLOSED' : next.some(l => l.receivedQty > 0) ? 'PARTIAL' : 'OPEN';
      db.collection('purchaseOrders').update(po.id, { lines: next, status });
      return db.collection('grns').insert({
        number: db.nextNumber('GRN', year()), date: nowISO(), poId: po.id, invoiceNo: str(body.invoiceNo, 'invoiceNo'), vendorId: po.vendorId, vehicleNo: typeof body.vehicleNo === 'string' ? body.vehicleNo : '',
        storeId: po.storeId, lines, photos: photos.map(p => ({ ...p, serverReceivedAt: nowISO() })), receivedBy: u.id, supplierEwayNo: supplierEwayNo || undefined,
        checklist: (body.checklist as Record<string, boolean> | undefined) ?? undefined, remarks: typeof body.remarks === 'string' ? body.remarks : undefined, purchaseReturnSuggestion: damaged.length ? damaged : undefined,
      });
    },
  },
];
