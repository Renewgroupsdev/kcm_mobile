import { MockAdapter } from '@/core/api/adapters/MockAdapter';
import { ApiError } from '@/core/api/errors';
import { MockDatabase } from '@/data/mock/db';
import { ID, seedDatabase } from '@/data/mock/seed';
import { nowISO } from '@/core/utils/date';
import { CallListItem } from '@/domain/models/views';
import { billBalance, callbackGroup, matchesCallFilter, sortCallList, summarizeCallList } from '@/domain/rules';
import { takePendingCall, usePendingCallStore } from '../services/pendingCall';

let db: MockDatabase;
let server: MockAdapter;
const as = (userId: string) => ({
  get: <T>(p: string, q?: Record<string, string>) => server.request<T>('GET', p, { userId, query: q }),
  post: <T>(p: string, body?: unknown) => server.request<T>('POST', p, { userId, body }),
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

describe('billBalance split', () => {
  it('Customer A example: due now 54,380 with TDS 6,110 shown separately', async () => {
    const bill = db.collection('bills').get('bill-101');
    expect(bill).toBeDefined();
    const b = billBalance(bill as NonNullable<typeof bill>);
    expect(b.totalPending).toBe(5438000);
    expect(b.tds).toBe(611000);
  });
});

const item = (o: Partial<CallListItem>): CallListItem => ({
  customerId: 'c', customerName: 'C', phone: '1', siteName: 's', balance: 100, dueNow: 100, retention: 0, tds: 0, totalPending: 100,
  overdueDays: 5, billCount: 1, promiseMissed: false, calledToday: false, saidPaid: false, ...o,
});

describe('call-list rules', () => {
  const now = '2026-12-21T05:00:00.000Z';
  it('filters missed promise / called today / aging', () => {
    expect(matchesCallFilter(item({ promiseMissed: true }), 'MISSED', now)).toBe(true);
    expect(matchesCallFilter(item({}), 'MISSED', now)).toBe(false);
    expect(matchesCallFilter(item({ calledToday: true }), 'NOT_CALLED', now)).toBe(false);
    expect(matchesCallFilter(item({ overdueDays: 31 }), 'OVER_30', now)).toBe(true);
    expect(matchesCallFilter(item({ overdueDays: 30 }), 'OVER_30', now)).toBe(false);
    expect(matchesCallFilter(item({ overdueDays: 61 }), 'OVER_60', now)).toBe(true);
    expect(matchesCallFilter(item({ callbackAt: '2026-12-21T04:00:00Z' }), 'CALLBACK_DUE', now)).toBe(true);
  });
  it('sorts and summarizes', () => {
    const list = [item({ customerId: 'a', overdueDays: 2, dueNow: 500 }), item({ customerId: 'b', overdueDays: 9, dueNow: 100, calledToday: true })];
    expect(sortCallList(list, 'OVERDUE')[0].customerId).toBe('b');
    expect(sortCallList(list, 'AMOUNT')[0].customerId).toBe('a');
    expect(summarizeCallList(list)).toMatchObject({ customers: 2, totalDueNow: 600, called: 1 });
  });
  it('groups call-backs', () => {
    expect(callbackGroup({ callbackAt: '2026-12-20T04:00:00Z' }, now)).toBe('OVERDUE');
    expect(callbackGroup({ callbackAt: '2026-12-21T10:00:00Z' }, now)).toBe('TODAY');
    expect(callbackGroup({ callbackAt: '2026-12-22T10:00:00Z' }, now)).toBe('TOMORROW');
    expect(callbackGroup({ callbackAt: '2026-12-30T10:00:00Z' }, now)).toBe('LATER');
  });
});

describe('call-list + log call API', () => {
  it('splits due now / retention / TDS and flags missed promise + called today', async () => {
    const acc = as(ID.uAcc);
    const list = await acc.get<CallListItem[]>('/followups/call-list');
    const a = list.find(x => x.customerId === ID.custA) as CallListItem;
    expect(a.totalPending).toBe(a.balance);
    expect(a.tds).toBeGreaterThanOrEqual(0);
    expect(a.promiseMissed).toBe(true);
    expect(a.calledToday).toBe(false);
    await acc.post('/followups/calls', { customerId: ID.custA, result: 'NO_ANSWER', remark: 'rang', callbackAt: nowISO() });
    const after = (await acc.get<CallListItem[]>('/followups/call-list')).find(x => x.customerId === ID.custA) as CallListItem;
    expect(after.calledToday).toBe(true);
  });
  it('validates promised date, amount and call-back', async () => {
    const acc = as(ID.uAcc);
    const base = { customerId: ID.custA, result: 'PROMISED', remark: 'x' };
    expect((await fail(acc.post('/followups/calls', { ...base, promisedDate: '2020-01-01T00:00:00Z', promisedAmount: 100 }))).messageKey).toBe('followup.err.datePast');
    expect((await fail(acc.post('/followups/calls', { ...base, promisedDate: nowISO(), promisedAmount: 99_999_999_999 }))).messageKey).toBe('followup.err.maxPending');
    const cb = await acc.post<{ callbackAt?: string }>('/followups/calls', { customerId: ID.custA, result: 'CALL_LATER', remark: 'later' });
    expect(cb.callbackAt).toBeTruthy();
  });
  it('PAID is only a tag: bill stays open', async () => {
    const acc = as(ID.uAcc);
    await acc.post('/followups/calls', { customerId: ID.custA, result: 'PAID', remark: 'says paid' });
    const f = await acc.get<{ saidPaid: boolean; balance: { totalPending: number } }>(`/customers/${ID.custA}/followup`);
    expect(f.saidPaid).toBe(true);
    expect(f.balance.totalPending).toBeGreaterThan(0);
  });
  it('reminders accept a date range', async () => {
    const from = '2000-01-01T00:00:00Z';
    const all = await as(ID.uAcc).get<{ kind: string }[]>('/reminders/due', { from, to: '2100-01-01T00:00:00Z' });
    expect(new Set(all.map(r => r.kind)).has('EMI')).toBe(true);
  });
});

describe('pending call', () => {
  it('opens the log sheet only within 10 minutes', () => {
    usePendingCallStore.getState().set('cust-1');
    expect(takePendingCall(Date.now() + 5 * 60_000)).toBe('cust-1');
    usePendingCallStore.getState().set('cust-1');
    expect(takePendingCall(Date.now() + 11 * 60_000)).toBeNull();
    expect(takePendingCall()).toBeNull();
  });
});
