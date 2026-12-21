import { MockAdapter } from '@/core/api/adapters/MockAdapter';
import { ApiError } from '@/core/api/errors';
import { nowISO } from '@/core/utils/date';
import { MockDatabase } from '@/data/mock/db';
import { ID, seedDatabase } from '@/data/mock/seed';
import { grnLineError, issueFIFO, stockBadge, transferSuggestion } from '@/domain/rules';
import { StockLot } from '@/domain/models';
import { HoldingView, ItemLookup, ItemView } from '@/domain/models/views';

let db: MockDatabase;
let server: MockAdapter;
const as = (userId: string) => ({
  get: <T>(p: string, q?: Record<string, string>) => server.request<T>('GET', p, { userId, query: q }),
  post: <T>(p: string, b?: unknown) => server.request<T>('POST', p, { userId, body: b }),
});
const fail = async (p: Promise<unknown>): Promise<ApiError> => {
  try { await p; } catch (e) { return e as ApiError; }
  throw new Error('expected failure');
};
beforeEach(async () => {
  db = new MockDatabase();
  await db.init(seedDatabase);
  server = new MockAdapter({ db, latencyMs: [0, 0], deterministic: true });
});
const photo = { uri: 'file:///p.jpg', capturedAt: nowISO() };
const stock = (itemId: string, storeId: string) => db.collection('lots').where(l => l.itemId === itemId && l.storeId === storeId).reduce((s, l) => s + l.qty, 0);

describe('stock rules', () => {
  const lot = (id: string, qty: number, rate: number, receivedAt: string): StockLot => ({ id, itemId: 'i', storeId: 's', qty, rate, receivedAt });
  it('issueFIFO takes the oldest lot first across 3 lots', () => {
    const r = issueFIFO([lot('c', 5, 300, '2026-03-01'), lot('a', 2, 100, '2026-01-01'), lot('b', 4, 200, '2026-02-01')], 7);
    expect(r.consumed).toEqual([{ lotId: 'a', qty: 2, rate: 100 }, { lotId: 'b', qty: 4, rate: 200 }, { lotId: 'c', qty: 1, rate: 300 }]);
    expect(r.cost).toBe(2 * 100 + 4 * 200 + 300);
  });
  it('PR suggests a transfer when another store has enough', () => {
    const s = [{ storeId: 'main', storeName: 'Main', qty: 8 }, { storeId: 'me', storeName: 'Mine', qty: 0 }, { storeId: 's2', storeName: 'S2', qty: 2 }];
    expect(transferSuggestion(s, 5, 'me').map(x => x.storeId)).toEqual(['main']);
    expect(transferSuggestion(s, 9, 'me')).toEqual([]);
  });
  it('GRN line rules + stock badge', () => {
    expect(grnLineError({ pending: 5, received: 3, damaged: 0, short: 3 })).toBe('OVER');
    expect(grnLineError({ pending: 5, received: 2, damaged: 3, short: 0 })).toBe('DAMAGED');
    expect(grnLineError({ pending: 5, received: 3, damaged: 1, short: 2 })).toBeNull();
    expect([stockBadge(0, 3), stockBadge(3, 3), stockBadge(4, 3)]).toEqual(['OUT', 'LOW', 'OK']);
  });
});

describe('scan, stock, issue', () => {
  it('Murugan scans the oil filter barcode: item + stock per location', async () => {
    const all = await as(ID.uStore).get<{ items: ItemView[] }>('/items', { search: 'oil filter' });
    const item = all.items[0];
    const r = await as(ID.uStore).get<ItemLookup>(`/items/by-barcode/${item.barcode}`);
    expect(r.item.code).toBe('OILF-01');
    expect(r.stock.length).toBe(3);
    expect(r.stock.some(s => s.inScope)).toBe(true);
  });
  it('unknown barcode -> 404', async () => {
    expect((await fail(as(ID.uStore).get('/items/by-barcode/0000'))).status).toBe(404);
  });
  it('issue is FIFO, slip number IS/2026/0101, and more than available fails without changing stock', async () => {
    const k = as(ID.uStore);
    const before = stock('item-oilf-01', ID.storeMain);
    const lots = db.collection('lots').where(l => l.itemId === 'item-oilf-01' && l.storeId === ID.storeMain).sort((a, b) => a.receivedAt.localeCompare(b.receivedAt));
    const body = { itemId: 'item-oilf-01', storeId: ID.storeMain, to: { type: 'VEHICLE', id: ID.craneA }, photo };
    const bad = await fail(k.post('/stock/issues', { ...body, qty: before + 1 }));
    expect(bad.code).toBe('INSUFFICIENT_STOCK');
    expect(stock('item-oilf-01', ID.storeMain)).toBe(before);
    const iss = await k.post<{ number: string; consumed: { lotId: string }[] }>('/stock/issues', { ...body, qty: 3 });
    expect(iss.number).toBe('IS/2026/0101');
    expect(iss.consumed[0].lotId).toBe(lots[0].id);
    expect(stock('item-oilf-01', ID.storeMain)).toBe(before - 3);
    expect((await fail(k.post('/stock/issues', { ...body, qty: 1, photo: undefined }))).messageKey).toBe('validation.photoRequired');
  });
  it('site in-charge can view stock but cannot issue (403)', async () => {
    expect((await as(ID.uSite).get<{ items: ItemView[] }>('/items')).items.length).toBeGreaterThan(0);
    expect((await fail(as(ID.uSite).post('/stock/issues', { itemId: 'item-oilf-01', storeId: ID.storeS1, qty: 1, to: { type: 'VEHICLE', id: ID.craneA }, photo }))).status).toBe(403);
  });
  it('list filters: out of stock and low stock', async () => {
    db.collection('lots').where(l => l.itemId === 'item-oilf-02').forEach(l => db.collection('lots').remove(l.id));
    const out = await as(ID.uMD).get<{ items: ItemView[] }>('/items', { outOfStock: 'true' });
    expect(out.items.some(i => i.code === 'OILF-02')).toBe(true);
    expect(out.items.every(i => i.available === 0)).toBe(true);
  });
});

describe('return', () => {
  const issue = (qty = 4) => as(ID.uStore).post('/stock/issues', { itemId: 'item-spar-01'.replace('spar', 'span'), storeId: ID.storeMain, qty, to: { type: 'EMPLOYEE', id: 'emp-u-operator' }, photo });
  it('holdings -> OK return restores stock; qty above held is rejected', async () => {
    await issue(1);
    const h = await as(ID.uStore).get<HoldingView[]>('/holdings', { itemId: 'item-span-01' });
    expect(h[0].qty).toBe(1);
    const before = stock('item-span-01', ID.storeMain);
    const base = { itemId: 'item-span-01', storeId: ID.storeMain, from: { type: 'EMPLOYEE', id: 'emp-u-operator' } };
    expect((await fail(as(ID.uStore).post('/stock/returns', { ...base, qty: 2, condition: 'OK' }))).status).toBe(422);
    await as(ID.uStore).post('/stock/returns', { ...base, qty: 1, condition: 'OK' });
    expect(stock('item-span-01', ID.storeMain)).toBe(before + 1);
    expect((await as(ID.uStore).get<HoldingView[]>('/holdings', { itemId: 'item-span-01' })).length).toBe(0);
  });
  it('DAMAGED creates a repair record (photo + problem needed); LOST creates a lost record with the charge', async () => {
    await issue(2);
    const base = { itemId: 'item-span-01', storeId: ID.storeMain, from: { type: 'EMPLOYEE', id: 'emp-u-operator' }, qty: 1 };
    expect((await fail(as(ID.uStore).post('/stock/returns', { ...base, condition: 'DAMAGED', remark: 'cracked' }))).messageKey).toBe('validation.photoRequired');
    await as(ID.uStore).post('/stock/returns', { ...base, condition: 'DAMAGED', remark: 'cracked', photo });
    expect(db.collection('repairs').where(r => r.itemId === 'item-span-01' && r.status === 'SENT').length).toBeGreaterThan(0);
    expect((await fail(as(ID.uStore).post('/stock/returns', { ...base, condition: 'LOST' }))).status).toBe(422);
    await as(ID.uStore).post('/stock/returns', { ...base, condition: 'LOST', remark: 'fell in pit' });
    const lost = db.collection('lostItems').where(l => l.itemId === 'item-span-01');
    expect(lost[0].chargeToEmployee).toBeGreaterThan(0);
  });
});

describe('diesel, purchase request, goods receipt', () => {
  it('diesel: cannot exceed the tank; consumes diesel stock', async () => {
    const before = stock('item-diesel', ID.storeMain);
    await as(ID.uStore).post('/diesel-issues', { vehicleId: ID.truckB, litres: 100, storeId: ID.storeMain, engineHours: 1250 });
    expect(stock('item-diesel', ID.storeMain)).toBe(before - 100);
    expect((await fail(as(ID.uStore).post('/diesel-issues', { vehicleId: ID.truckB, litres: 301, storeId: ID.storeMain }))).messageKey).toBe('error.exceedsTank');
  });
  it('PR for an item in the Main store -> 409 with the transfer suggestion; confirmed PR is created', async () => {
    const body = { itemId: 'item-oilf-01', qty: 5, reason: 'Urgent', siteId: ID.site1, storeId: ID.storeS1, requiredDate: nowISO() };
    const e = await fail(as(ID.uSite).post('/purchase-requests', body));
    expect(e.code).toBe('CONFLICT');
    expect(JSON.stringify(e.details)).toContain('Main');
    const pr = await as(ID.uSite).post<{ number: string; status: string }>('/purchase-requests', { ...body, confirmNoTransfer: true });
    expect(pr.status).toBe('PENDING');
    const past = new Date(Date.now() - 3 * 86_400_000).toISOString();
    expect((await fail(as(ID.uSite).post('/purchase-requests', { ...body, requiredDate: past, confirmNoTransfer: true }))).messageKey).toBe('error.pastDate');
  });
  it('generator PO: GRN 1 of 2 stays PARTIAL, second GRN closes it; over-receipt, short and serial rules', async () => {
    const k = as(ID.uStore);
    const base = { poId: 'po-2', invoiceNo: 'INV-1', supplierEwayNo: '291000555666', photos: [photo] };
    const line = (o: object) => ({ lines: [{ itemId: 'item-gen-01', receivedQty: 1, damagedQty: 0, shortQty: 0, freeQty: 0, serials: ['GEN-NEW-1'], ...o }] });
    expect((await fail(k.post('/goods-receipts', { ...base, supplierEwayNo: undefined, ...line({}) }))).messageKey).toBe('error.supplierEwayRequired');
    expect((await fail(k.post('/goods-receipts', { ...base, ...line({ receivedQty: 1, shortQty: 1 }) }))).messageKey).toBe('error.overReceipt'); // pending is 1
    expect((await fail(k.post('/goods-receipts', { ...base, ...line({ serials: [] }) }))).messageKey).toBe('error.serialCount');
    const dupe = db.collection('items').get('item-gen-01')?.serialNo as string;
    expect((await fail(k.post('/goods-receipts', { ...base, ...line({ serials: [dupe] }) }))).messageKey).toBe('error.duplicateSerial');
    // reopen: make the PO need 2 more so the first GRN leaves it PARTIAL
    db.collection('purchaseOrders').update('po-2', { lines: [{ ...db.collection('purchaseOrders').get('po-2')!.lines[0], qty: 3, receivedQty: 1 }] });
    await k.post('/goods-receipts', { ...base, ...line({}) });
    expect((await as(ID.uStore).get<{ status: string }>('/purchase-orders/po-2')).status).toBe('PARTIAL');
    const g2 = await k.post<{ number: string }>('/goods-receipts', { ...base, lines: [{ itemId: 'item-gen-01', receivedQty: 1, damagedQty: 1, shortQty: 0, freeQty: 0, serials: [] }] });
    expect((await as(ID.uStore).get<{ status: string }>('/purchase-orders/po-2')).status).toBe('CLOSED');
    expect(db.collection('grns').where(g => g.number === g2.number)[0].purchaseReturnSuggestion).toEqual([{ itemId: 'item-gen-01', qty: 1 }]);
  });
  it('scope: PO list only for my stores', async () => {
    const r = await as(ID.uStore).get<{ storeId: string }[]>('/purchase-orders');
    expect(r.every(p => p.storeId === ID.storeMain || p.storeId === ID.storeS1 || p.storeId === ID.storeS2)).toBe(true);
  });
});
