import { MockAdapter } from '@/core/api/adapters/MockAdapter';
import { ApiError } from '@/core/api/errors';
import { MockDatabase } from '@/data/mock/db';
import { ID, seedDatabase } from '@/data/mock/seed';

let server: MockAdapter;
const get = (userId: string, p: string) => server.request<unknown>('GET', p, { userId });
const fail = async (p: Promise<unknown>): Promise<ApiError> => { try { await p; } catch (e) { return e as ApiError; } throw new Error('expected failure'); };
beforeEach(async () => {
  const db = new MockDatabase();
  await db.init(seedDatabase);
  server = new MockAdapter({ db, latencyMs: [0, 0], deterministic: true });
});

/** Sensitive-amount audit: a SITE_INCHARGE must never receive profit / ledger / finance money. */
describe('sensitive amounts hidden from Site In-charge', () => {
  it.each(['/finance/summary', '/finance/site-pnl', '/finance/customer-pnl', '/finance/vehicle-pnl', '/ledgers'])('%s is forbidden', async path => {
    expect((await fail(get(ID.uSite, path))).status).toBe(403);
  });
  it('the MD can read the same data', async () => {
    await expect(get(ID.uMD, '/finance/summary')).resolves.toBeDefined();
  });
  it('dashboard widgets: sensitive ones are absent or carry no money values', async () => {
    const w = (await get(ID.uSite, '/dashboard/widgets')) as { config?: { sensitive?: boolean }; data?: unknown }[];
    w.filter(x => x.config?.sensitive).forEach(x => expect(JSON.stringify(x.data ?? null)).not.toMatch(/paise|amount|profit/i));
  });
  it('navigation never lists finance screens for Site In-charge', async () => {
    const nav = JSON.stringify(await get(ID.uSite, '/me/navigation'));
    expect(nav).not.toMatch(/finance|ledger|profit/i);
  });
});
