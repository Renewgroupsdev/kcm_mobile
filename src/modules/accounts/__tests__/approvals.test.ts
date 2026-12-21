import { MockAdapter } from '@/core/api/adapters/MockAdapter';
import { ApiError } from '@/core/api/errors';
import { MockDatabase } from '@/data/mock/db';
import { ID, seedDatabase } from '@/data/mock/seed';
import { nowISO } from '@/core/utils/date';
import { ApprovalItem, MovementView, GadarErectionView } from '@/domain/models/views';
import { gadarDateError, gadarNumber, machineryProcess, maskAccount, movementStatus, payeeMismatch, totalMismatch, canEditGadar } from '@/domain/rules';

let db: MockDatabase;
let server: MockAdapter;
const as = (userId: string) => ({
  get: <T>(p: string, q?: Record<string, string>) => server.request<T>('GET', p, { userId, query: q }),
  post: <T>(p: string, body?: unknown) => server.request<T>('POST', p, { userId, body }),
  put: <T>(p: string, body?: unknown) => server.request<T>('PUT', p, { userId, body }),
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

const eway = { minLimitPaise: 5_000_000, machinerySpecialLimitPaise: 5_000_000_000 };

describe('rules', () => {
  it('machineryProcess boundaries: "above" in the doc means strictly greater', () => {
    expect(machineryProcess(5_000_000, eway)).toBe('NONE'); // exactly ₹50,000
    expect(machineryProcess(5_000_001, eway)).toBe('NORMAL');
    expect(machineryProcess(5_000_000_000, eway)).toBe('NORMAL'); // exactly ₹5 Cr
    expect(machineryProcess(5_000_000_001, eway)).toBe('SPECIAL'); // ₹5 Cr + 1 paise
  });
  it('total mismatch, payee mismatch, account mask', () => {
    expect(totalMismatch({ lines: [{ amount: 100 }, { amount: 50 }] as never, total: 150 })).toBeNull();
    expect(totalMismatch({ lines: [{ amount: 100 }] as never, total: 150 })).toEqual({ stored: 150, calculated: 100 });
    expect(payeeMismatch({ payeeName: 'United Tyres', accountHolderName: 'United Tyes' })).toBe(true);
    expect(payeeMismatch({ payeeName: 'United Tyres', accountHolderName: ' united  tyres ' })).toBe(false);
    expect(payeeMismatch({ payeeName: 'A' })).toBe(false);
    expect(maskAccount('50100123456789')).toBe('XXXXXXXXXX6789');
  });
  it('movement status', () => {
    expect(movementStatus({ process: 'SPECIAL', mdApproval: { stage: 1, roleRequired: 'MD', status: 'PENDING' } })).toBe('AWAITING_APPROVAL');
    expect(movementStatus({ process: 'SPECIAL', mdApproval: { stage: 1, roleRequired: 'MD', status: 'APPROVED' } })).toBe('IN_TRANSIT');
    expect(movementStatus({ process: 'NORMAL' })).toBe('IN_TRANSIT');
  });
  it('gadar date lock + number + same-day edit', () => {
    const now = '2026-12-10T05:00:00Z';
    expect(gadarDateError('2026-12-11T05:00:00Z', now, 15)).toBe('future');
    expect(gadarDateError('2026-11-20T05:00:00Z', now, 15)).toBeNull(); // last month open until the 15th
    expect(gadarDateError('2026-10-20T05:00:00Z', now, 15)).toBe('locked');
    expect(gadarDateError('2026-11-20T05:00:00Z', '2026-12-20T05:00:00Z', 15)).toBe('locked');
    expect(gadarNumber(7, 2026)).toBe('GE/2026/0007');
    expect(canEditGadar({ enteredBy: 'u', createdAt: now }, 'u', '2026-12-10T10:00:00Z')).toBe(true);
    expect(canEditGadar({ enteredBy: 'u', createdAt: now }, 'u', '2026-12-11T10:00:00Z')).toBe(false);
    expect(canEditGadar({ enteredBy: 'u', createdAt: now }, 'x', now)).toBe(false);
  });
});

describe('fund approval chain', () => {
  it('stores approver sees only stage-1; approvals move 1 -> 2 -> 3 -> 4 -> APPROVED with notifications', async () => {
    const inbox = await as(ID.uStores).get<ApprovalItem[]>('/approvals', { segment: 'PENDING' });
    expect(inbox.filter(i => i.kind === 'FUND').map(i => i.id)).toEqual(['fr-36']);
    expect(inbox.filter(i => i.kind !== 'FUND').map(i => i.kind).sort()).toEqual(['PURCHASE', 'TRANSFER']); // inventory items reuse the same engine
    await as(ID.uStores).post('/fund-requests/fr-36/decision', { action: 'APPROVE' });
    expect(db.collection('notifications').count(n => n.userId === ID.uPurchase && n.entityId === 'fr-36')).toBe(1);
    expect((await as(ID.uStores).get<ApprovalItem[]>('/approvals', { segment: 'PENDING', type: 'FUND' }))).toHaveLength(0);
    expect((await as(ID.uStores).get<ApprovalItem[]>('/approvals', { segment: 'DECIDED' })).map(i => i.id)).toContain('fr-36');
    expect((await fail(as(ID.uStores).post('/fund-requests/fr-36/decision', { action: 'APPROVE' }))).code).toBe('CONFLICT'); // cannot approve twice
    await as(ID.uPurchase).post('/fund-requests/fr-36/decision', { action: 'APPROVE' });
    await as(ID.uChief).post('/fund-requests/fr-36/decision', { action: 'APPROVE' });
    const done = await as(ID.uMD).post<{ status: string }>('/fund-requests/fr-36/decision', { action: 'APPROVE' });
    expect(done.status).toBe('APPROVED');
  });
  it('wrong stage is forbidden; reject needs a remark and is final', async () => {
    expect((await fail(as(ID.uChief).post('/fund-requests/fr-36/decision', { action: 'APPROVE' }))).status).toBe(403);
    expect((await fail(as(ID.uChief).post('/fund-requests/fr-38/decision', { action: 'REJECT', remark: '  ' }))).status).toBe(422);
    const r = await as(ID.uChief).post<{ status: string }>('/fund-requests/fr-38/decision', { action: 'REJECT', remark: 'Bill missing' });
    expect(r.status).toBe('REJECTED');
    expect(db.collection('notifications').count(n => n.type === 'FUND_RESULT' && n.entityId === 'fr-38')).toBe(1);
    expect((await fail(as(ID.uMD).post('/fund-requests/fr-38/decision', { action: 'APPROVE' }))).code).toBe('CONFLICT'); // immutable
  });
  it('seeded total mismatch cannot be approved (409) and is flagged', async () => {
    const fr = await as(ID.uPurchase).get<{ mismatch: { stored: number; calculated: number } | null; lines: { accountHolderName?: string }[] }>('/fund-requests/fr-37');
    expect(fr.mismatch).toEqual({ stored: 13_088_100, calculated: 11_225_000 });
    expect(fr.lines[0].accountHolderName).toBe('United Tyes');
    expect((await fail(as(ID.uPurchase).post('/fund-requests/fr-37/decision', { action: 'APPROVE' }))).code).toBe('CONFLICT');
    expect((await as(ID.uPurchase).post<{ status: string }>('/fund-requests/fr-37/decision', { action: 'REJECT', remark: 'fix total' })).status).toBe('REJECTED');
  });
  it('"All" is MD only; workflows are served', async () => {
    expect((await fail(as(ID.uChief).get('/approvals', { segment: 'ALL' }))).status).toBe(403);
    expect((await as(ID.uMD).get<ApprovalItem[]>('/approvals', { segment: 'ALL' })).some(i => i.kind === 'MACHINERY')).toBe(true);
    const wf = await as(ID.uMD).get<{ stages: unknown[]; remarkRequiredOn: string[] }>('/workflows/FUND_REQUEST');
    expect(wf.stages).toHaveLength(4);
    expect(wf.remarkRequiredOn).toEqual(['REJECT']);
  });
});

describe('machinery movement', () => {
  it('Crane A ₹6 Cr = SPECIAL awaiting MD; JCB C ₹25 L = NORMAL with e-way number', async () => {
    const list = await as(ID.uMD).get<MovementView[]>('/machinery-movements');
    const crane = list.find(m => m.id === 'mv-1') as MovementView;
    const jcb = list.find(m => m.id === 'mv-2') as MovementView;
    expect(crane.process).toBe('SPECIAL');
    expect(crane.status).toBe('AWAITING_APPROVAL');
    expect(jcb.process).toBe('NORMAL');
    expect(jcb.ewayBillNo).toBeTruthy();
    expect((await fail(as(ID.uMD).post('/machinery-movements/mv-1/decision', { action: 'REJECT' }))).status).toBe(422);
    const ok = await as(ID.uMD).post<MovementView>('/machinery-movements/mv-1/decision', { action: 'APPROVE' });
    expect(ok.status).toBe('IN_TRANSIT');
  });
  it('arrival: outside the destination boundary needs a reason; inside does not', async () => {
    const site2 = db.collection('sites').get(ID.site2);
    const c = site2?.center as { lat: number; lng: number };
    const far = { uri: 'file:///a.jpg', capturedAt: nowISO(), lat: c.lat + 1, lng: c.lng };
    const e = await fail(as(ID.uSite).post('/machinery-movements/mv-2/arrival', { photo: far }));
    expect(e.messageKey).toBe('movement.err.reasonRequired');
    const withReason = await as(ID.uSite).post<MovementView>('/machinery-movements/mv-2/arrival', { photo: far, reason: 'Gate closed, parked outside' });
    expect(withReason.arrival?.outsideSite).toBe(true);
    expect(withReason.status).toBe('ARRIVED');
    expect((await fail(as(ID.uSite).post('/machinery-movements/mv-2/arrival', { photo: far, reason: 'again' }))).code).toBe('CONFLICT');
  });
  it('inside the boundary: no reason needed', async () => {
    const c = db.collection('sites').get(ID.site2)?.center as { lat: number; lng: number };
    const r = await as(ID.uSite).post<MovementView>('/machinery-movements/mv-2/arrival', { photo: { uri: 'file:///a.jpg', capturedAt: nowISO(), lat: c.lat, lng: c.lng } });
    expect(r.arrival?.outsideSite).toBeUndefined();
  });
});

describe('gadar entry', () => {
  const base = { date: nowISO(), siteId: ID.site1, vehicleId: ID.craneA, gadarCount: 2, totalDays: 1, totalTons: 24.5 };
  it('auto serial, count vs available, date rules, same-day edit', async () => {
    const si = as(ID.uSite);
    const e1 = await si.post<GadarErectionView>('/gadar-erections', base);
    expect(e1.number).toMatch(/^GE\/\d{4}\/0007$/);
    expect((await si.post<GadarErectionView>('/gadar-erections', base)).number).toMatch(/0008$/);
    expect((await fail(si.post('/gadar-erections', { ...base, gadarCount: 99 }))).messageKey).toBe('gadar.err.available');
    expect((await fail(si.post('/gadar-erections', { ...base, date: '2999-01-01T00:00:00Z' }))).messageKey).toBe('gadar.err.future');
    expect((await fail(si.post('/gadar-erections', { ...base, date: '2020-01-01T00:00:00Z' }))).messageKey).toBe('gadar.err.locked');
    expect((await fail(si.post('/gadar-erections', { ...base, siteId: ID.site3 }))).status).toBe(403);
    expect(e1.canEdit).toBe(true);
    const upd = await si.put<GadarErectionView>(`/gadar-erections/${e1.id}`, { ...base, gadarCount: 3 });
    expect(upd.gadarCount).toBe(3);
    expect((await fail(si.put('/gadar-erections/ger-1', base))).status).toBe(403); // old seeded entry: read-only
    const sum = await si.get<{ total: number; perSite: unknown[] }>('/gadars/summary');
    expect(sum.total).toBeGreaterThan(0);
  });
});
