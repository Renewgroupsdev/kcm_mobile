import { MockAdapter } from '@/core/api/adapters/MockAdapter';
import { ApiError } from '@/core/api/errors';
import { nowISO } from '@/core/utils/date';
import { MockDatabase } from '@/data/mock/db';
import { ID, seedDatabase } from '@/data/mock/seed';
import { canTransfer, daysOverdue, gatePassState, nextTransferStatus, transferBadge } from '@/domain/rules';
import { ApprovalItem, GatePassView, RepairView, ReturnableView, TransferView } from '@/domain/models/views';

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
const photo = { uri: 'file:///x.jpg', capturedAt: nowISO() };
const request = (item: string, qty: number, extra: object = {}) =>
  as(ID.uStore).post<TransferView>('/transfers', { fromStoreId: ID.storeMain, toStoreId: ID.storeS1, lines: [{ itemId: item, qty }], ...extra });

describe('transfer status machine', () => {
  it('allows only the documented moves', () => {
    expect(nextTransferStatus('REQUESTED', 'APPROVE')).toBe('APPROVED');
    expect(nextTransferStatus('REQUESTED', 'REJECT')).toBe('REJECTED');
    expect(nextTransferStatus('APPROVED', 'DISPATCH')).toBe('IN_TRANSIT');
    expect(nextTransferStatus('IN_TRANSIT', 'RECEIVE')).toBe('COMPLETED');
    expect(canTransfer('REQUESTED', 'RECEIVE')).toBe(false);
    expect(canTransfer('REQUESTED', 'DISPATCH')).toBe(false);
    expect(canTransfer('COMPLETED', 'APPROVE')).toBe(false);
    expect(canTransfer('REJECTED', 'DISPATCH')).toBe(false);
  });
  it('gate pass validity, days overdue, badge', () => {
    expect(gatePassState('2026-12-02T10:00:00Z', '2026-12-01T10:00:00Z')).toEqual({ expired: false, hoursLeft: 24 });
    expect(gatePassState('2026-12-02T10:00:00Z', '2026-12-02T10:00:01Z').expired).toBe(true);
    expect(daysOverdue('2026-12-10', '2026-12-15T05:00:00Z')).toBe(5);
    expect(daysOverdue('2026-12-20', '2026-12-15T05:00:00Z')).toBe(0);
    expect(transferBadge([{ status: 'APPROVED', fromMine: true, toMine: false }, { status: 'IN_TRANSIT', fromMine: false, toMine: true }, { status: 'IN_TRANSIT', fromMine: true, toMine: false }])).toBe(2);
  });
});

describe('transfer flow', () => {
  it('tyres ₹80,000: e-way needed; approval creates the EWB; dispatch -> IN_TRANSIT with gate pass +24 h', async () => {
    const t = await request('item-tyre-01', 4);
    expect(t.value).toBe(8_000_000);
    expect(t.ewayRequired).toBe(true);
    expect((await fail(as(ID.uStore).post(`/transfers/${t.id}/dispatch`, { photo }))).code).toBe('CONFLICT'); // not approved yet
    const a = await as(ID.uStores).post<TransferView>(`/transfers/${t.id}/approve`, { action: 'APPROVE' });
    expect(a.ewayBillNo).toBeTruthy();
    expect((await fail(as(ID.uStore).post(`/transfers/${t.id}/dispatch`, {}))).messageKey).toBe('validation.photoRequired');
    const before = db.collection('lots').where(l => l.itemId === 'item-tyre-01' && l.storeId === ID.storeMain).reduce((s, l) => s + l.qty, 0);
    const d = await as(ID.uStore).post<TransferView>(`/transfers/${t.id}/dispatch`, { photo, transporter: 'SRK Logistics', vehicleNo: 'TN 21 AB 1234' });
    expect(d.status).toBe('IN_TRANSIT');
    expect(db.collection('lots').where(l => l.itemId === 'item-tyre-01' && l.storeId === ID.storeMain).reduce((s, l) => s + l.qty, 0)).toBe(before - 4);
    const gp = await as(ID.uStore).get<GatePassView>(`/gate-passes/${d.gatePassId}`);
    expect(Date.parse(gp.validUntil) - Date.parse(gp.issuedAt)).toBe(24 * 3_600_000);
    expect(gp.expired).toBe(false);
    expect(gp.ewayBillNo).toBe(a.ewayBillNo);
    expect((await as(ID.uStore).get<GatePassView>(`/gate-passes/by-qr/${gp.id}`)).number).toBe(gp.number);
    db.collection('gatePasses').update(gp.id, { validUntil: new Date(Date.now() - 3600_000).toISOString() });
    expect((await as(ID.uStore).get<GatePassView>(`/gate-passes/${gp.id}`)).expired).toBe(true);
  });
  it('filters ₹12,000: no e-way, gate pass only', async () => {
    const t = await request('item-oilf-01', 10, { returnable: false });
    expect(t.ewayRequired).toBe(false);
    await as(ID.uStores).post(`/transfers/${t.id}/approve`, { action: 'APPROVE' });
    const d = await as(ID.uStore).post<TransferView>(`/transfers/${t.id}/dispatch`, { photo });
    expect(d.gatePass?.ewayBillNo).toBeUndefined();
  });
  it('request checks stock in the from-location; returnable needs a due date', async () => {
    expect((await fail(request('item-tyre-01', 99999))).code).toBe('INSUFFICIENT_STOCK');
    expect((await fail(request('item-oilf-01', 1, { returnable: true }))).status).toBe(422);
  });
  it('site in-charge receives with 1 short -> photo needed, discrepancy + notification to sender', async () => {
    const t = await request('item-oilf-01', 10);
    await as(ID.uStores).post(`/transfers/${t.id}/approve`, { action: 'APPROVE' });
    await as(ID.uStore).post(`/transfers/${t.id}/dispatch`, { photo });
    const lines = [{ itemId: 'item-oilf-01', qty: 10, receivedQty: 9, damagedQty: 0 }];
    expect((await fail(as(ID.uSite).post(`/transfers/${t.id}/receive`, { lines }))).messageKey).toBe('validation.photoRequired');
    const before = db.collection('lots').where(l => l.itemId === 'item-oilf-01' && l.storeId === ID.storeS1).reduce((s, l) => s + l.qty, 0);
    const r = await as(ID.uSite).post<TransferView>(`/transfers/${t.id}/receive`, { lines, photo });
    expect(r.status).toBe('COMPLETED');
    expect(r.discrepancy).toEqual([{ itemId: 'item-oilf-01', shortQty: 1, damagedQty: 0 }]);
    expect(db.collection('lots').where(l => l.itemId === 'item-oilf-01' && l.storeId === ID.storeS1).reduce((s, l) => s + l.qty, 0)).toBe(before + 9);
    expect(db.collection('notifications').count(n => n.userId === ID.uStore && n.entityId === t.id && n.titleKey === 'notification.transfer.discrepancy')).toBe(1);
  });
  it('invalid transitions -> CONFLICT (receive a REQUESTED transfer; approve twice; reject needs remark)', async () => {
    const t = await request('item-oilf-01', 1);
    expect((await fail(as(ID.uSite).post(`/transfers/${t.id}/receive`, {}))).code).toBe('CONFLICT');
    expect((await fail(as(ID.uStores).post(`/transfers/${t.id}/reject`, {}))).status).toBe(422);
    await as(ID.uStores).post(`/transfers/${t.id}/reject`, { remark: 'Not needed' });
    expect((await fail(as(ID.uStores).post(`/transfers/${t.id}/approve`, { action: 'APPROVE' }))).code).toBe('CONFLICT');
  });
  it('permissions: site in-charge cannot dispatch or approve', async () => {
    const t = await request('item-oilf-01', 1);
    expect((await fail(as(ID.uSite).post(`/transfers/${t.id}/approve`, { action: 'APPROVE' }))).status).toBe(403);
    expect((await fail(as(ID.uSite).post(`/transfers/${t.id}/dispatch`, { photo }))).status).toBe(403);
  });
});

describe('returnables, repairs, approvals inbox', () => {
  it('seeded overdue returnable shows days overdue', async () => {
    const r = await as(ID.uStore).get<ReturnableView[]>('/returnables', { overdue: 'true' });
    expect(r.length).toBeGreaterThan(0);
    expect(r.every(x => x.daysOverdue > 0)).toBe(true);
  });
  it('an issued returnable tool past its date is listed', async () => {
    await as(ID.uStore).post('/stock/issues', { itemId: 'item-span-01', storeId: ID.storeMain, qty: 1, to: { type: 'EMPLOYEE', id: 'emp-u-operator' }, photo, returnable: true, expectedReturnDate: '2026-01-01' });
    const r = await as(ID.uStore).get<ReturnableView[]>('/returnables', { overdue: 'true' });
    expect(r.some(x => x.kind === 'HOLDING' && x.holder === 'Selvam')).toBe(true);
  });
  it('repair received back / replaced; replaced needs both part numbers', async () => {
    await as(ID.uStore).post('/stock/issues', { itemId: 'item-span-01', storeId: ID.storeMain, qty: 1, to: { type: 'EMPLOYEE', id: 'emp-u-operator' }, photo });
    await as(ID.uStore).post('/stock/returns', { itemId: 'item-span-01', storeId: ID.storeMain, qty: 1, from: { type: 'EMPLOYEE', id: 'emp-u-operator' }, condition: 'DAMAGED', remark: 'bent', photo });
    const list = await as(ID.uStore).get<RepairView[]>('/repairs', { status: 'SENT' });
    const id = list.find(r => r.itemId === 'item-span-01')!.id;
    expect((await fail(as(ID.uStore).post(`/repairs/${id}/received`, { status: 'REPLACED', oldPartNo: 'A1' }))).status).toBe(422);
    const done = await as(ID.uStore).post<RepairView>(`/repairs/${id}/received`, { status: 'REPLACED', oldPartNo: 'A1', newPartNo: 'B2', warrantyClaim: 'WC-77' });
    expect(done.status).toBe('REPLACED');
    expect((await fail(as(ID.uStore).post(`/repairs/${id}/received`, { status: 'RECEIVED_BACK' }))).code).toBe('CONFLICT');
  });
  it('approvers see purchase requests and transfers in the same inbox and can decide them', async () => {
    const inbox = await as(ID.uPurchase).get<ApprovalItem[]>('/approvals', { segment: 'PENDING', type: 'PURCHASE' });
    expect(inbox.length).toBeGreaterThan(0);
    expect((await fail(as(ID.uPurchase).post(`/purchase-requests/${inbox[0].id}/decision`, { action: 'REJECT' }))).status).toBe(422);
    await as(ID.uPurchase).post(`/purchase-requests/${inbox[0].id}/decision`, { action: 'APPROVE' });
    expect(db.collection('purchaseRequests').get(inbox[0].id)?.status).toBe('APPROVED');
    expect((await as(ID.uPurchase).get<ApprovalItem[]>('/approvals', { segment: 'DECIDED' })).some(i => i.id === inbox[0].id)).toBe(true);
  });
});
