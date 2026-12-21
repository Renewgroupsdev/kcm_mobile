import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { QueryClientProvider } from '@tanstack/react-query';
import { flushOutbox, queryClient, setAdapter, useDevFlags, useOutboxStore, loadOutbox } from '@/core/api';
import { MockAdapter } from '@/core/api/adapters/MockAdapter';
import { useSessionStore } from '@/core/session';
import { ENV } from '@/config/env';
import { istDate } from '@/core/utils/date';
import { MockDatabase } from '@/data/mock/db';
import { ID, seedDatabase } from '@/data/mock/seed';
import { at } from '@/data/mock/seed/helpers';
import { repositories as r } from '@/data/repositories';
import { useStartWork, useEndWork } from '@/data/queries';
import { overlayPending } from '../viewmodels/workState';
import { useWorkListViewModel } from '../viewmodels/useWorkListViewModel';

jest.mock('@/core/navigation', () => ({ ...jest.requireActual('@/core/navigation'), navigateTo: jest.fn() }));

let db: MockDatabase;
const photo = (when: string, name = 'p') => ({ uri: `file:///docs/${name}.jpg`, capturedAt: when, lat: 12.8348, lng: 79.9535 });
const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
const call = <T,>(method: 'GET' | 'POST', path: string, body?: unknown, userId: string = ID.uOperator) => new MockAdapter({ db, latencyMs: [0, 0], deterministic: true }).request<T>(method, path, { userId, body, query: path === '/me/assignments' ? { date: istDate() } : undefined });
const fail = async (p: Promise<unknown>) => { try { await p; } catch (e) { return e as { code: string; status: number; messageKey: string }; } throw new Error('expected failure'); };

beforeEach(async () => {
  db = new MockDatabase();
  await db.init(seedDatabase);
  setAdapter(new MockAdapter({ db, latencyMs: [0, 0] }));
  useSessionStore.setState({ userId: ID.uOperator });
  useDevFlags.setState({ offline: false, mockErrorRate: 0 });
  useOutboxStore.setState({ items: [], loaded: true });
  queryClient.clear();
});
afterAll(() => { queryClient.clear(); setAdapter(null); ENV.USE_MOCK_API = true; });

describe('mock handlers', () => {
  it('start twice -> CONFLICT; end 09:00-17:30 on a 09:00-17:00 assignment = 8.5 actual / 0.5 OT; site in-charge notified', async () => {
    const log = await call<{ id: string }>('POST', '/worklogs/start', { assignmentId: 'wa-today-operator', photo: photo(at('09:00')) });
    expect((await fail(call('POST', '/worklogs/start', { assignmentId: 'wa-today-operator', photo: photo(at('09:01')) }))).code).toBe('CONFLICT');
    const ended = await call<{ actualHours: number; overtimeHours: number }>('POST', `/worklogs/${log.id}/end`, { photo: photo(at('17:30'), 'e') });
    expect(ended.actualHours).toBe(8.5);
    expect(ended.overtimeHours).toBe(0.5);
    expect(db.collection('assignments').get('wa-today-operator')?.status).toBe('COMPLETED');
    expect(db.collection('notifications').count(n => n.userId === ID.uSite && n.type === 'OVERTIME')).toBe(1);
    expect((await fail(call('POST', `/worklogs/${log.id}/end`, { photo: photo(at('18:00')) }))).code).toBe('CONFLICT');
  });
  it('end before start is rejected; no overtime = no notification', async () => {
    const log = await call<{ id: string }>('POST', '/worklogs/start', { assignmentId: 'wa-today-operator', photo: photo(at('10:00')) });
    expect((await fail(call('POST', `/worklogs/${log.id}/end`, { photo: photo(at('09:00')) }))).code).toBe('VALIDATION');
    await call('POST', `/worklogs/${log.id}/end`, { photo: photo(at('17:00')) });
    expect(db.collection('notifications').count(n => n.type === 'OVERTIME')).toBe(0);
  });
  it('only today; one running work per vehicle; others cannot touch my assignment', async () => {
    const past = db.collection('assignments').insert({ ...db.collection('assignments').get('wa-today-operator')!, id: 'old', date: at('00:00', -3), allocatedStart: at('09:00', -3), allocatedEnd: at('17:00', -3), status: 'ASSIGNED' } as never);
    expect((await fail(call('POST', '/worklogs/start', { assignmentId: past.id, photo: photo(at('09:00', -3)) }))).code).toBe('VALIDATION');
    const second = db.collection('assignments').insert({ ...db.collection('assignments').get('wa-today-operator')!, id: 'evening', allocatedStart: at('18:00'), allocatedEnd: at('22:00') } as never);
    await call('POST', '/worklogs/start', { assignmentId: 'wa-today-operator', photo: photo(at('09:00')) });
    expect((await fail(call('POST', '/worklogs/start', { assignmentId: second.id, photo: photo(at('18:00')) }))).code).toBe('CONFLICT');
    expect((await fail(call('POST', '/worklogs/start', { assignmentId: 'wa-today-driver', photo: photo(at('09:00')) }))).status).toBe(403);
  });
  it('assignment list carries vehicle, site, customer, in-charge; detail carries engine hours', async () => {
    const [a] = await call<{ vehicle: { name: string }; customerName: string; inCharge: { name: string }; log: unknown; sundayPolicy: string }[]>('GET', '/me/assignments');
    expect(a.vehicle.name).toBe('Crane A');
    expect(a.customerName).toContain('Customer A');
    expect(a.inCharge.name).toBe('Senthil K');
    expect(a.log).toBeNull();
    expect(['CHARGED', 'COMPLIMENTARY']).toContain(a.sundayPolicy);
  });
  it('diesel entry: litres above tank capacity (Crane A = 200 L) rejected; 200 accepted', async () => {
    const body = { vehicleId: ID.craneA, rate: 9200, station: 'IOC', photo: photo(at('12:00'), 'bill') };
    expect((await fail(call('POST', '/diesel-bills', { ...body, litres: 201 }))).code).toBe('VALIDATION');
    const ok = await call<{ bill: { amount: number } }>('POST', '/diesel-bills', { ...body, litres: 200 });
    expect(ok.bill.amount).toBe(200 * 9200);
    const opts = await call<{ value: string; meta: { tankCapacityL: number } }[]>('GET', '/masters/vehicles');
    expect(opts[0].meta.tankCapacityL).toBe(200);
  });
});

describe('overlayPending (offline queue merged into cards)', () => {
  it('shows STARTED + pending for a queued start, COMPLETED for a queued end', async () => {
    const [a] = await r.work.myAssignments();
    const start = { id: 'q1', method: 'POST' as const, path: '/worklogs/start', body: { id: 'L1', assignmentId: a.id, photo: photo(at('09:00')) }, createdAt: '', attempts: 0 };
    const [c1] = overlayPending([a], [start]);
    expect(c1.status).toBe('STARTED');
    expect(c1.pending).toBe(true);
    expect(c1.log?.id).toBe('L1');
    const end = { id: 'q2', method: 'POST' as const, path: '/worklogs/L1/end', body: { photo: photo(at('17:00')), remark: 'ok' }, createdAt: '', attempts: 0 };
    const [c2] = overlayPending([a], [start, end]);
    expect(c2.status).toBe('COMPLETED');
    expect(c2.log?.remark).toBe('ok');
    expect(overlayPending([a], [])[0].pending).toBe(false);
  });
});

describe('useWorkListViewModel status transitions', () => {
  it('ASSIGNED -> STARTED -> COMPLETED online', async () => {
    const list = await renderHook(() => useWorkListViewModel(), { wrapper });
    const act1 = await renderHook(() => ({ s: useStartWork(), e: useEndWork() }), { wrapper });
    await waitFor(() => expect(list.result.current.assignments[0]?.status).toBe('ASSIGNED'));
    const a = list.result.current.assignments[0];
    expect(a.vehicle?.name).toBe('Crane A');

    await act(async () => { await act1.result.current.s.mutateAsync({ logId: 'L9', assignmentId: a.id, photo: photo(at('09:00')) }); });
    await waitFor(() => expect(list.result.current.assignments[0].status).toBe('STARTED'));
    expect(list.result.current.assignments[0].pending).toBe(false);

    const log = list.result.current.assignments[0].log!;
    await act(async () => { await act1.result.current.e.mutateAsync({ assignmentId: a.id, logId: log.id, photo: photo(at('17:30')) }); });
    await waitFor(() => expect(list.result.current.assignments[0].status).toBe('COMPLETED'));
    expect(list.result.current.assignments[0].log?.overtimeHours).toBe(0.5);
  });

  it('offline START + END are queued, cards stay correct, everything syncs when back online', async () => {
    await loadOutbox();
    const list = await renderHook(() => useWorkListViewModel(), { wrapper });
    const m = await renderHook(() => ({ s: useStartWork(), e: useEndWork() }), { wrapper });
    await waitFor(() => expect(list.result.current.assignments[0]?.status).toBe('ASSIGNED'));
    const a = list.result.current.assignments[0];

    useDevFlags.setState({ offline: true });
    let res: { queued: boolean } | undefined;
    await act(async () => { res = await m.result.current.s.mutateAsync({ logId: 'LQ', assignmentId: a.id, photo: photo(at('09:00')) }); });
    expect(res?.queued).toBe(true);
    await waitFor(() => expect(list.result.current.assignments[0].status).toBe('STARTED'));
    expect(list.result.current.assignments[0].pending).toBe(true);

    await act(async () => { await m.result.current.e.mutateAsync({ assignmentId: a.id, logId: 'LQ', photo: photo(at('17:30')) }); });
    expect(useOutboxStore.getState().items).toHaveLength(2);
    expect(db.collection('workLogs').get('LQ')).toBeUndefined(); // server has nothing yet

    useDevFlags.setState({ offline: false });
    let sent = 0;
    await act(async () => { sent = await flushOutbox(); });
    expect(sent).toBe(2);
    expect(useOutboxStore.getState().items).toHaveLength(0);
    expect(db.collection('workLogs').get('LQ')?.overtimeHours).toBe(0.5);
    expect(db.collection('assignments').get(a.id)?.status).toBe('COMPLETED');
  });
});
