import { MockAdapter } from '@/core/api/adapters/MockAdapter';
import { ApiError } from '@/core/api/errors';
import { MockDatabase } from '@/data/mock/db';
import { ID, seedDatabase } from '@/data/mock/seed';
import { NotificationView } from '@/domain/models/views';

let db: MockDatabase;
let server: MockAdapter;
const as = (userId: string) => ({
  get: <T>(p: string) => server.request<T>('GET', p, { userId }),
  post: <T>(p: string, b?: unknown) => server.request<T>('POST', p, { userId, body: b }),
  del: <T>(p: string) => server.request<T>('DELETE', p, { userId }),
});
const fail = async (p: Promise<unknown>): Promise<ApiError> => { try { await p; } catch (e) { return e as ApiError; } throw new Error('expected failure'); };
beforeEach(async () => {
  db = new MockDatabase();
  await db.init(seedDatabase);
  server = new MockAdapter({ db, latencyMs: [0, 0], deterministic: true });
});

describe('notification centre API', () => {
  it('mark all read, delete one (only mine), register device', async () => {
    const md = as(ID.uMD);
    await md.post('/notifications/read-all');
    expect((await md.get<NotificationView[]>('/notifications')).every(n => n.read)).toBe(true);
    const first = (await md.get<NotificationView[]>('/notifications'))[0];
    if (first) {
      expect((await fail(as(ID.uAcc).del(`/notifications/${first.id}`))).status).toBe(404);
      await md.del(`/notifications/${first.id}`);
      expect((await md.get<NotificationView[]>('/notifications')).some(n => n.id === first.id)).toBe(false);
    }
    await md.post('/devices/register', { token: 'tok-1', platform: 'android' });
    await as(ID.uSite).post('/devices/register', { token: 'tok-1', platform: 'android' });
    expect(db.collection('devices').count()).toBe(1); // same token = same row, now owned by the latest user
    expect((await fail(md.post('/devices/register', { token: '', platform: 'android' }))).status).toBe(422);
  });
});
