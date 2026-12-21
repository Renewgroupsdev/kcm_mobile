import { AppConfig, User } from '@/domain/models';
import { MAX_SCHEDULED, registerReminderProvider, reminderProviders, runReminderScheduler } from '../reminders/ReminderScheduler';

const mockSchedule = jest.fn(async (i: { id?: string }) => i.id ?? 'x');
const mockCancel = jest.fn(async (_id: string) => undefined);
jest.mock('@/core/services/notifications', () => ({
  scheduleLocal: (i: { id?: string }) => mockSchedule(i), cancelNotification: (id: string) => mockCancel(id),
}));

const mockStore = new Map<string, string>();
jest.mock('@/core/storage/storage', () => ({
  getItem: async (k: string) => (mockStore.has(k) ? JSON.parse(mockStore.get(k) as string) : null),
  setItem: async (k: string, v: unknown) => { mockStore.set(k, JSON.stringify(v)); },
}));

const user = { id: 'u1' } as User;
const config = { notifications: { quietStart: '21:00', quietEnd: '07:00', localReminders: true } } as AppConfig;
const now = new Date('2026-12-21T04:00:00.000Z');
const at = (min: number) => new Date(now.getTime() + min * 60_000);
let items: { id: string; at: Date; title?: string }[] = [];
let fail = false;

beforeAll(() => {
  registerReminderProvider({ id: 'a', enabled: () => true, collect: async () => items.map(i => ({ id: i.id, at: i.at, title: i.title ?? 'T', body: 'B', type: 'CALL_BACK_DUE' })) });
  registerReminderProvider({ id: 'broken', enabled: () => true, collect: async () => { if (fail) { throw new Error('boom'); } return []; } });
  registerReminderProvider({ id: 'off', enabled: () => false, collect: async () => { throw new Error('must not run'); } });
});
beforeEach(() => { mockStore.clear(); mockSchedule.mockClear(); mockCancel.mockClear(); items = []; fail = false; });

describe('ReminderScheduler', () => {
  it('has a provider registry', () => {
    expect(reminderProviders().map(p => p.id)).toEqual(expect.arrayContaining(['a', 'broken', 'off']));
  });
  it('is idempotent: a second run schedules nothing new', async () => {
    items = [{ id: 'r1', at: at(30) }, { id: 'r2', at: at(60) }];
    expect(await runReminderScheduler({ user, config, now })).toMatchObject({ scheduled: 2, kept: 0, cancelled: 0 });
    expect(await runReminderScheduler({ user, config, now })).toMatchObject({ scheduled: 0, kept: 2, cancelled: 0 });
    expect(mockSchedule).toHaveBeenCalledTimes(2);
  });
  it('reschedules a changed reminder and cancels one that is gone; ignores past ones', async () => {
    items = [{ id: 'r1', at: at(30) }, { id: 'r2', at: at(60) }, { id: 'old', at: at(-5) }];
    await runReminderScheduler({ user, config, now });
    items = [{ id: 'r1', at: at(45) }];
    expect(await runReminderScheduler({ user, config, now })).toMatchObject({ scheduled: 1, cancelled: 1, kept: 0 });
    expect(mockCancel).toHaveBeenCalledWith('r2');
    expect(mockSchedule).not.toHaveBeenCalledWith(expect.objectContaining({ id: 'old' }));
  });
  it(`never schedules more than ${MAX_SCHEDULED}; the nearest win`, async () => {
    items = Array.from({ length: 80 }, (_, i) => ({ id: `r${i}`, at: at(10 + i) }));
    const r = await runReminderScheduler({ user, config, now });
    expect(r.scheduled).toBe(MAX_SCHEDULED);
    const ids = mockSchedule.mock.calls.map(c => c[0].id);
    expect(ids).toContain('r0');
    expect(ids).not.toContain('r79');
  });
  it('a failing provider does not stop the others', async () => {
    items = [{ id: 'r1', at: at(30) }];
    fail = true;
    expect((await runReminderScheduler({ user, config, now })).scheduled).toBe(1);
  });
  it('flag off (server pushes) or logged out cancels everything local', async () => {
    items = [{ id: 'r1', at: at(30) }];
    await runReminderScheduler({ user, config, now });
    const off = { notifications: { ...config.notifications, localReminders: false } } as AppConfig;
    expect(await runReminderScheduler({ user, config: off, now })).toMatchObject({ scheduled: 0, cancelled: 1 });
    items = [{ id: 'r1', at: at(30) }];
    await runReminderScheduler({ user, config, now });
    expect((await runReminderScheduler({ user: null, config, now })).cancelled).toBe(1);
  });
});
