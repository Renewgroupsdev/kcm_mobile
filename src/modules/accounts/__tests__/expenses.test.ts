import { MockAdapter } from '@/core/api/adapters/MockAdapter';
import { ApiError } from '@/core/api/errors';
import { MockDatabase } from '@/data/mock/db';
import { ID, seedDatabase } from '@/data/mock/seed';
import { Expense } from '@/domain/models';
import { ExpenseBalance, TeamExpenseRow, VehicleDocView } from '@/domain/models/views';
import { billRequired, crossesLimit, isFutureDate, isPeriodClosed, limitTone } from '@/domain/rules';
import { istDate, nowISO } from '@/core/utils/date';

let db: MockDatabase;
let server: MockAdapter;
const as = (userId: string) => ({
  get: <T>(p: string, q?: Record<string, string>) => server.request<T>('GET', p, { userId, query: q }),
  post: <T>(p: string, b?: unknown) => server.request<T>('POST', p, { userId, body: b }),
  patch: <T>(p: string, b?: unknown) => server.request<T>('PATCH', p, { userId, body: b }),
  del: <T>(p: string) => server.request<T>('DELETE', p, { userId }),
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
const photo = { uri: 'file:///bill.jpg', capturedAt: nowISO() };
const body = (o: object = {}) => ({ date: nowISO(), category: 'REPAIR', amount: 50_000, billPhoto: photo, ...o });

describe('expense rules', () => {
  const cfg = { monthlyLimitPaise: 3_000_000, mode: 'LIMIT' as const, noBillCategories: ['FOOD'], noBillBelowPaise: 20_000, billMandatory: true, monthCloseDay: 15 };
  it('bill needed unless small food', () => {
    expect(billRequired(cfg, 'FOOD', 19_999)).toBe(false);
    expect(billRequired(cfg, 'FOOD', 20_000)).toBe(true);
    expect(billRequired(cfg, 'REPAIR', 100)).toBe(true);
    expect(billRequired({ ...cfg, billMandatory: false }, 'REPAIR', 100)).toBe(false);
  });
  it('future date, period lock, limit crossing, tone', () => {
    expect(isFutureDate('2026-12-22', '2026-12-21')).toBe(true);
    expect(isPeriodClosed('2026-11-30', '2026-12-21', 15)).toBe(true);
    expect(isPeriodClosed('2026-11-30', '2026-12-10', 15)).toBe(false);
    expect(crossesLimit(cfg, 2_900_000, 200_000)).toBe(true);
    expect(crossesLimit({ ...cfg, mode: 'ALLOWANCE' }, 2_900_000, 200_000)).toBe(false);
    expect([limitTone(0.5), limitTone(0.9), limitTone(1.2)]).toEqual(['ok', 'warn', 'over']);
  });
});

describe('employee expenses (Divya)', () => {
  it('balance = given - spent; adding ₹500 updates it; rejected entries are excluded', async () => {
    const d = as(ID.uEmployee);
    const before = await d.get<ExpenseBalance>('/me/expense-balance');
    expect(before.balance).toBe(before.given - before.spent);
    const added = await d.post<Expense>('/expenses', body({ amount: 50_000 }));
    const after = await d.get<ExpenseBalance>('/me/expense-balance');
    expect(after.balance).toBe(before.balance - 50_000);
    db.collection('expenses').update(added.id, { status: 'REJECTED' });
    expect((await d.get<ExpenseBalance>('/me/expense-balance')).balance).toBe(before.balance);
  });
  it('bill photo is optional; future date and Other remark are checked', async () => {
    const d = as(ID.uEmployee);
    await d.post('/expenses', body({ billPhoto: undefined }));
    await d.post('/expenses', body({ billPhoto: undefined, category: 'FOOD', amount: 15_000 }));
    const future = new Date(Date.now() + 3 * 86_400_000).toISOString();
    expect((await fail(d.post('/expenses', body({ date: future })))).messageKey).toBe('error.futureDate');
    expect((await fail(d.post('/expenses', body({ category: 'OTHER' })))).messageKey).toBe('validation.otherRequired');
    expect((await fail(d.post('/expenses', body({ category: 'OTHER', categoryOther: 'ab' })))).messageKey).toBe('validation.otherRequired');
    const ok = (await d.post('/expenses', body({ category: 'OTHER', categoryOther: '  Gate  pass ', billPhoto: undefined }))) as { categoryOther?: string };
    expect(ok.categoryOther).toBe('Gate pass');
    expect(((await d.post('/expenses', body({ category: 'FOOD', categoryOther: 'x', billPhoto: undefined }))) as { categoryOther?: string }).categoryOther).toBeUndefined();
  });
  it('crossing the monthly limit flips overLimit', async () => {
    const d = as(ID.uEmployee);
    await d.post('/expenses', body({ amount: 3_100_000 }));
    const b = await d.get<ExpenseBalance>('/me/expense-balance');
    expect(b.overLimit).toBe(true);
  });
  it('edit / delete only while SUBMITTED and created today', async () => {
    const d = as(ID.uEmployee);
    const e = await d.post<Expense>('/expenses', body());
    expect((await d.patch<Expense>(`/expenses/${e.id}`, body({ amount: 60_000 }))).amount).toBe(60_000);
    db.collection('expenses').update(e.id, { status: 'VERIFIED' });
    expect((await fail(d.patch(`/expenses/${e.id}`, body()))).code).toBe('CONFLICT');
    const e2 = await d.post<Expense>('/expenses', body());
    db.collection('expenses').update(e2.id, { createdAt: new Date(Date.now() - 2 * 86_400_000).toISOString() });
    expect((await fail(d.del(`/expenses/${e2.id}`))).code).toBe('CONFLICT');
    const e3 = await d.post<Expense>('/expenses', body());
    await d.del(`/expenses/${e3.id}`);
    expect(db.collection('expenses').get(e3.id)).toBeUndefined();
  });
  it("cannot touch someone else's expense", async () => {
    const e = await as(ID.uEmployee).post<Expense>('/expenses', body());
    expect((await fail(as(ID.uOperator).del(`/expenses/${e.id}`))).status).toBe(403);
  });
  it('month filter + advances', async () => {
    const d = as(ID.uEmployee);
    const m = istDate(nowISO()).slice(0, 7);
    expect((await d.get<Expense[]>('/me/expenses', { month: m })).every(e => istDate(e.date).startsWith(m))).toBe(true);
    expect((await d.get<unknown[]>('/me/advances')).length).toBeGreaterThan(0);
  });
});

describe('team expenses + driver documents', () => {
  it('MD and chief accountant see the team; operator gets 403', async () => {
    const rows = await as(ID.uMD).get<TeamExpenseRow[]>('/expenses/team');
    expect(rows.length).toBeGreaterThan(1);
    expect(rows[0].balance).toBe(rows[0].given - rows[0].spent);
    expect((await fail(as(ID.uOperator).get('/expenses/team'))).status).toBe(403);
    expect((await fail(as(ID.uOperator).get('/expenses/team/emp-u-employee'))).status).toBe(403);
    const one = await as(ID.uMD).get<{ expenses: Expense[] }>(`/expenses/team/${rows[0].employeeId}`);
    expect(Array.isArray(one.expenses)).toBe(true);
  });
  it('driver Prakash sees Truck B third-party certificate with days left', async () => {
    const docs = await as(ID.uDriver).get<VehicleDocView[]>('/me/vehicle-documents');
    const tp = docs.find(d => d.type === 'THIRD_PARTY');
    expect(tp?.vehicleName).toBe('Truck B');
    expect(typeof tp?.daysLeft).toBe('number');
    expect(docs.every(d => d.vehicleId === ID.truckB)).toBe(true);
  });
});
