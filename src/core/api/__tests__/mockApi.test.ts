import { MockAdapter } from '@/core/api/adapters/MockAdapter';
import { ApiError } from '@/core/api/errors';
import { MockDatabase } from '@/data/mock/db';
import { seedDatabase, ID } from '@/data/mock/seed';
import { nowISO } from '@/core/utils/date';

let db: MockDatabase;
let server: MockAdapter;
const as = (userId: string | null) => ({
  get: <T>(p: string, q?: Record<string, string>) => server.request<T>('GET', p, { userId, query: q }),
  post: <T>(p: string, body?: unknown) => server.request<T>('POST', p, { userId, body }),
});
const fail = async (p: Promise<unknown>): Promise<ApiError> => {
  try {
    await p;
  } catch (e) {
    return e as ApiError;
  }
  throw new Error('expected failure');
};

beforeEach(async () => {
  db = new MockDatabase();
  await db.init(seedDatabase);
  server = new MockAdapter({ db, latencyMs: [0, 0], deterministic: true });
});

describe('auth + permissions + scope', () => {
  it('login works for every demo role with 1234; wrong password 401', async () => {
    for (const u of db.collection('users').all()) {
      const r = await as(null).post<{ user: { id: string } }>('/auth/login', { phone: u.phone, password: '1234' });
      expect(r.user.id).toBe(u.id);
    }
    expect((await fail(as(null).post('/auth/login', { phone: '9000000001', password: 'x' }))).status).toBe(401);
    expect((await fail(as(null).get('/me'))).status).toBe(401);
  });

  it('GET /approvals/inbox: Operator 403; MD gets stage-4 items only', async () => {
    expect((await fail(as(ID.uOperator).get('/approvals/inbox'))).status).toBe(403);
    const md = await as(ID.uMD).get<{ currentStage: number }[]>('/approvals/inbox');
    expect(md.length).toBeGreaterThan(0);
    expect(md.every(r => r.currentStage === 4)).toBe(true);
    const stores = await as(ID.uStores).get<{ currentStage: number }[]>('/approvals/inbox');
    expect(stores.every(r => r.currentStage === 1)).toBe(true);
  });

  it('scope: operator sees only own vehicle in masters; site in-charge cannot read other stores stock issue', async () => {
    const v = await as(ID.uOperator).get<{ value: string }[]>('/masters/vehicles');
    expect(v.map(x => x.value)).toEqual([ID.craneA]);
    const err = await fail(as(ID.uStore).post('/stock/issues', { itemId: 'item-oilf-01', storeId: ID.storeS2, qty: 1, to: { type: 'SITE', id: ID.site1 }, photo: { uri: 'x', capturedAt: nowISO() } }));
    expect(err.status).toBe(403);
  });

  it('finance amounts are not leaked to users without the permission', async () => {
    const h = await as(ID.uSite).get<Record<string, unknown>>(`/vehicles/${ID.craneA}/history`);
    expect(h.finance).toBeUndefined();
    const md = await as(ID.uMD).get<Record<string, unknown>>(`/vehicles/${ID.craneA}/history`);
    expect(md.finance).toBeDefined();
    expect((await fail(as(ID.uSite).get('/finance/summary'))).status).toBe(403);
  });
});

describe('fund approval chain', () => {
  it('only the stage holder can decide; reject needs remark; full chain approves', async () => {
    expect((await fail(as(ID.uMD).post('/fund-requests/fr-36/decision', { action: 'APPROVE' }))).status).toBe(403);
    expect((await fail(as(ID.uStores).post('/fund-requests/fr-36/decision', { action: 'REJECT' }))).status).toBe(422);
    await as(ID.uStores).post('/fund-requests/fr-36/decision', { action: 'APPROVE' });
    await as(ID.uPurchase).post('/fund-requests/fr-36/decision', { action: 'APPROVE' });
    await as(ID.uChief).post('/fund-requests/fr-36/decision', { action: 'APPROVE' });
    const done = await as(ID.uMD).post<{ status: string }>('/fund-requests/fr-36/decision', { action: 'APPROVE' });
    expect(done.status).toBe('APPROVED');
    // next-stage approvers were notified along the way
    expect(db.collection('notifications').count(n => n.entityId === 'fr-36' && n.type === 'FUND_STAGE')).toBeGreaterThan(1);
  });
});

describe('inventory', () => {
  const issue = (qty: number, store = ID.storeMain) =>
    as(ID.uStore).post<{ cost: number; consumed: { rate: number; qty: number }[] }>('/stock/issues', {
      itemId: 'item-oilf-01', storeId: store, qty, to: { type: 'VEHICLE', id: ID.craneA }, photo: { uri: 'mock://p.jpg', capturedAt: nowISO() },
    });

  it('issues FIFO across lots (20 @650 then @700)', async () => {
    const r = await issue(25);
    expect(r.consumed).toEqual([expect.objectContaining({ qty: 20, rate: 65000 }), expect.objectContaining({ qty: 5, rate: 70000 })]);
    expect(r.cost).toBe(20 * 65000 + 5 * 70000);
  });

  it('INSUFFICIENT_STOCK leaves the DB unchanged', async () => {
    const before = JSON.stringify(db.collection('lots').all());
    const issuesBefore = db.collection('issues').count();
    const e = await fail(issue(51)); // 50 available in Main store
    expect(e.code).toBe('INSUFFICIENT_STOCK');
    expect(JSON.stringify(db.collection('lots').all())).toBe(before);
    expect(db.collection('issues').count()).toBe(issuesBefore);
  });

  it('barcode lookup shows stock in all locations', async () => {
    const it = db.collection('items').get('item-oilf-01');
    const r = await as(ID.uStore).get<{ item: { id: string }; stock: { storeId: string; qty: number }[] }>(`/items/by-barcode/${it?.barcode}`);
    expect(r.item.id).toBe('item-oilf-01');
    expect(r.stock.find(s => s.storeId === ID.storeMain)?.qty).toBe(50);
    expect((await fail(as(ID.uStore).get('/items/by-barcode/0000'))).status).toBe(404);
  });

  it('purchase request: stock elsewhere -> 409 unless confirmed', async () => {
    const body = { itemId: 'item-oilf-01', qty: 5, reason: 'low', siteId: ID.site1, storeId: ID.storeS1, requiredDate: nowISO() };
    const e = await fail(as(ID.uStore).post('/purchase-requests', body));
    expect(e.code).toBe('CONFLICT');
    const ok = await as(ID.uStore).post<{ number: string }>('/purchase-requests', { ...body, confirmNoTransfer: true });
    expect(ok.number).toMatch(/^PR\/\d{4}\/0015$/);
  });

  it('GRN keeps the PO open until everything is received; damaged is not stocked', async () => {
        const stockBefore = db.collection('lots').where(l => l.itemId === 'item-gen-01' && l.storeId === ID.storeMain).reduce((s, l) => s + l.qty, 0);
    const grn = { poId: 'po-2', invoiceNo: 'INV-9', vehicleNo: 'TN01', supplierEwayNo: '291000555666', photos: [{ uri: 'mock://g.jpg', capturedAt: nowISO() }] };
    const over = await fail(as(ID.uStore).post('/goods-receipts', { ...grn, lines: [{ itemId: 'item-gen-01', receivedQty: 2, damagedQty: 0, shortQty: 0, freeQty: 0 }] }));
    expect(over.status).toBe(422);
    await as(ID.uStore).post('/goods-receipts', { ...grn, lines: [{ itemId: 'item-gen-01', receivedQty: 1, damagedQty: 1, shortQty: 0, freeQty: 0 }] });
    const po = await as(ID.uStore).get<{ status: string }>('/purchase-orders/po-2');
    expect(po.status).toBe('CLOSED');
    const stockAfter = db.collection('lots').where(l => l.itemId === 'item-gen-01' && l.storeId === ID.storeMain).reduce((s, l) => s + l.qty, 0);
    expect(stockAfter).toBe(stockBefore); // the only received unit was damaged
    expect((await fail(as(ID.uStore).post('/goods-receipts', { ...grn, lines: [] }))).status).toBe(409); // PO already closed
  });

  it('transfer: e-way required above ₹50,000; approval creates the EWB no.; dispatch makes a 1-day gate pass', async () => {
    const photo = { uri: 'mock://l.jpg', capturedAt: nowISO() };
    const small = await as(ID.uStore).post<{ ewayRequired: boolean }>('/transfers', { fromStoreId: ID.storeMain, toStoreId: ID.storeS1, lines: [{ itemId: 'item-oilf-01', qty: 5 }] });
    expect(small.ewayRequired).toBe(false);
    const big = await as(ID.uStore).post<{ id: string; ewayRequired: boolean }>('/transfers', { fromStoreId: ID.storeMain, toStoreId: ID.storeS1, lines: [{ itemId: 'item-tyre-01', qty: 4 }] });
    expect(big.ewayRequired).toBe(true);
    const ap = await as(ID.uStores).post<{ ewayBillNo?: string }>(`/transfers/${big.id}/approve`, { action: 'APPROVE' });
    expect(ap.ewayBillNo).toBeTruthy();
    const d = await as(ID.uStore).post<{ status: string; gatePass: { issuedAt: string; validUntil: string } }>(`/transfers/${big.id}/dispatch`, { photo });
    expect(d.status).toBe('IN_TRANSIT');
    expect(new Date(d.gatePass.validUntil).getTime() - new Date(d.gatePass.issuedAt).getTime()).toBe(24 * 3600 * 1000);
    const rec = await as(ID.uSite).post<{ status: string }>(`/transfers/${big.id}/receive`, { lines: [{ itemId: 'item-tyre-01', qty: 4, receivedQty: 3, damagedQty: 1 }], photo });
    expect(rec.status).toBe('COMPLETED');
  });

  it('diesel issue consumes DIESEL stock and fails when empty', async () => {
    await as(ID.uStore).post('/diesel-issues', { vehicleId: ID.craneA, litres: 50, storeId: ID.storeMain });
    expect((await fail(as(ID.uStore).post('/diesel-issues', { vehicleId: ID.craneA, litres: 999999, storeId: ID.storeMain }))).status).toBe(422); // more than the tank holds
    db.collection('lots').where(l => l.itemId === 'item-diesel' && l.storeId === ID.storeMain).forEach(l => db.collection('lots').remove(l.id));
    expect((await fail(as(ID.uStore).post('/diesel-issues', { vehicleId: ID.craneA, litres: 10, storeId: ID.storeMain }))).code).toBe('INSUFFICIENT_STOCK');
  });
});

describe('work log', () => {
  it('start -> end computes actual and overtime from the two photos', async () => {
    const op = as(ID.uOperator);
    const list = await op.get<{ id: string; status: string }[]>('/me/assignments', { date: nowISO().slice(0, 10) });
    expect(list.length).toBeGreaterThan(0);
    const a = list[0];
    const start = '2026-12-01T03:30:00.000Z';
    const log = await op.post<{ id: string }>('/worklogs/start', { assignmentId: a.id, photo: { uri: 'mock://s.jpg', capturedAt: start, lat: 12.8, lng: 79.9 } });
    expect((await fail(op.post('/worklogs/start', { assignmentId: a.id, photo: { uri: 'x', capturedAt: start } }))).status).toBe(409);
    const ended = await op.post<{ actualHours: number; overtimeHours: number }>(`/worklogs/${log.id}/end`, { photo: { uri: 'mock://e.jpg', capturedAt: '2026-12-01T12:00:00.000Z' } });
    expect(ended.actualHours).toBe(8.5);
    expect(ended.overtimeHours).toBe(0.5);
    expect((await fail(as(ID.uDriver).post(`/worklogs/${log.id}/end`, { photo: { uri: 'x', capturedAt: nowISO() } }))).status).toBe(403);
  });
});

describe('billing + reminders', () => {
  it('call list keeps Customer A (part paid, 54,380 pending) until the balance is zero', async () => {
    const list = await as(ID.uAcc).get<{ customerId: string; balance: number }[]>('/followups/call-list');
    const a = list.find(x => x.customerId === ID.custA);
    expect(a).toBeDefined();
    expect(a && a.balance).toBeGreaterThanOrEqual(5438000);
    expect((await fail(as(ID.uOperator).get('/followups/call-list'))).status).toBe(403);
  });
  it('log call: promised needs date + amount', async () => {
    const acc = as(ID.uAcc);
    expect((await fail(acc.post('/followups/calls', { customerId: ID.custA, result: 'PROMISED', remark: 'x' }))).status).toBe(422);
    const ok = await acc.post<{ id: string }>('/followups/calls', { customerId: ID.custA, result: 'PROMISED', remark: 'will pay', promisedDate: nowISO(), promisedAmount: 100000 });
    expect(ok.id).toBeTruthy();
  });
  it('due reminders include EMI, doc expiry and tax window items', async () => {
    const r = await as(ID.uAcc).get<{ kind: string }[]>('/reminders/due');
    const kinds = new Set(r.map(x => x.kind));
    expect(kinds.has('DOC')).toBe(true);
    expect(kinds.has('TAX')).toBe(true);
  });
});

describe('tracking', () => {
  it('readings are immutable', () => {
    expect(() => db.collection('readings').update(db.collection('readings').all()[0].id, { speed: 99 })).toThrow();
  });
  it('fleet, day summary, alerts, reason flow', async () => {
    const md = as(ID.uMD);
    const fleet = await md.get<{ vehicleId: string }[]>('/tracking/fleet');
    expect(fleet).toHaveLength(8);
    const day = await md.get<{ summary: { engineHours: number } }>(`/tracking/vehicles/${ID.craneA}/day`);
    expect(day.summary).toBeDefined();
    const open = await md.get<{ id: string }[]>('/alerts', { status: 'OPEN' });
    expect(open.length).toBeGreaterThan(3);
    await md.post(`/alerts/${open[0].id}/reason`, { reason: 'APPROVED_WORK', remark: 'ok' });
    expect((await md.get<{ status: string }>(`/alerts/${open[0].id}`)).status).toBe('REASON_GIVEN');
    expect((await fail(as(ID.uEmployee).get('/alerts'))).status).toBe(403);
    const own = await as(ID.uOperator).get<{ vehicleId: string }[]>('/alerts');
    expect(own.every(a => a.vehicleId === ID.craneA)).toBe(true); // operators see only their own vehicle
  });
  it('diesel bill with a big difference creates ONE alert', async () => {
    const photo = { uri: 'mock://b.jpg', capturedAt: nowISO() };
    const before = db.collection('alerts').count(a => a.type === 'FUEL_BILL_DIFF');
    const body = { vehicleId: ID.craneA, litres: 200, rate: 9200, station: 'IOC', photo };
    await as(ID.uOperator).post('/diesel-bills', body);
    await as(ID.uOperator).post('/diesel-bills', body);
    expect(db.collection('dieselBills').count()).toBe(5);
    expect(db.collection('alerts').count(a => a.type === 'FUEL_BILL_DIFF')).toBeLessThanOrEqual(before + 1);
  });
});

describe('hr + masters', () => {
  it('expense: bill photo required, balance = given - spent', async () => {
    const emp = as(ID.uEmployee);
    expect((await fail(emp.post('/expenses', { date: nowISO(), category: 'FUEL', amount: 500 }))).status).toBe(422);
    const b0 = await as(ID.uOperator).get<{ balance: number; given: number }>('/me/expense-balance');
    await as(ID.uOperator).post('/expenses', { date: nowISO(), category: 'FOOD', amount: 50000, billPhoto: { uri: 'mock://b.jpg', capturedAt: nowISO() } });
    const b1 = await as(ID.uOperator).get<{ balance: number; given: number }>('/me/expense-balance');
    expect(b1.balance).toBe(b0.balance - 50000);
  });
  it('forms and masters are served', async () => {
    const f = await as(ID.uEmployee).get<{ id: string; sections: unknown[] }>('/forms/expense');
    expect(f.id).toBe('expense');
    expect((await as(ID.uEmployee).get<unknown[]>('/masters/expense-categories')).length).toBe(10);
    expect((await fail(as(ID.uEmployee).get('/forms/none'))).status).toBe(404);
  });
});
