import { MockAdapter } from '@/core/api/adapters/MockAdapter';
import { buildNavigation } from '@/core/navigation/buildNavigation';
import { registry } from '@/core/navigation/screenRegistry';
import { SCREEN } from '@/core/navigation/screenIds';
import { MockDatabase } from '@/data/mock/db';
import { ID, seedDatabase } from '@/data/mock/seed';
import { registerAllScreens } from '@/modules';
import { DashboardWidget, NavigationItem, User } from '@/domain/models';

let db: MockDatabase;
let server: MockAdapter;
const get = <T>(userId: string, path: string) => server.request<T>('GET', path, { userId });

beforeAll(() => registerAllScreens());
beforeEach(async () => {
  db = new MockDatabase();
  await db.init(seedDatabase);
  server = new MockAdapter({ db, latencyMs: [0, 0], deterministic: true });
});

async function navFor(userId: string) {
  const user = await get<User>(userId, '/me');
  const items = await get<NavigationItem[]>(userId, '/me/navigation');
  return { user, cfg: buildNavigation(items, user) };
}

const TABS: Record<string, string[]> = {
  [ID.uOperator]: [SCREEN.home, SCREEN.worklog, SCREEN.expenses, SCREEN.alerts],
  [ID.uDriver]: [SCREEN.home, SCREEN.worklog, SCREEN.expenses, SCREEN.alerts],
  [ID.uAcc]: [SCREEN.home, SCREEN.callList, SCREEN.reminders, SCREEN.customers],
  [ID.uChief]: [SCREEN.home, SCREEN.approvals, SCREEN.callList, SCREEN.customers],
  [ID.uMD]: [SCREEN.home, SCREEN.approvals, SCREEN.fleet, SCREEN.vehicles],
  [ID.uSite]: [SCREEN.home, SCREEN.fleet, SCREEN.gadar, SCREEN.vehicles],
  [ID.uStore]: [SCREEN.home, SCREEN.scan, SCREEN.stock, SCREEN.transfers],
  [ID.uStores]: [SCREEN.home, SCREEN.approvals, SCREEN.stock],
  [ID.uPurchase]: [SCREEN.home, SCREEN.approvals, SCREEN.stock],
  [ID.uEmployee]: [SCREEN.home, SCREEN.expenses, SCREEN.payslips],
};

describe('tabs per role (server navigation + registry + permissions)', () => {
  it.each(Object.entries(TABS))('%s', async (userId, expected) => {
    const { cfg } = await navFor(userId);
    expect(cfg.tabs.map(t => t.screenId)).toEqual(expected);
  });
});

describe('More menu', () => {
  it('never repeats a tab screen and respects permissions', async () => {
    const md = (await navFor(ID.uMD)).cfg;
    const ids = md.menu.flatMap(s => s.items.map(i => i.screenId));
    expect(ids).not.toContain(SCREEN.approvals); // already a tab
    expect(ids).toEqual(expect.arrayContaining([SCREEN.movements, SCREEN.finance, SCREEN.alerts]));
    expect(ids).not.toContain(SCREEN.scan); // MD cannot issue stock
    const op = (await navFor(ID.uOperator)).cfg;
    const opIds = op.menu.flatMap(s => s.items.map(i => i.screenId));
    expect(opIds).not.toContain(SCREEN.approvals);
    expect(opIds).toContain(SCREEN.payslips);
    expect(op.quickActions.map(q => q.screenId)).toEqual([SCREEN.expenseAdd, SCREEN.dieselEntry]);
  });
  it('driver alone sees driver documents', async () => {
    const d = (await navFor(ID.uDriver)).cfg.menu.flatMap(s => s.items.map(i => i.screenId));
    const o = (await navFor(ID.uOperator)).cfg.menu.flatMap(s => s.items.map(i => i.screenId));
    expect(d).toContain(SCREEN.driverDocs);
    expect(o).not.toContain(SCREEN.driverDocs);
  });
});

describe('screen access', () => {
  it('operator cannot open approvals (registry) and the API says 403', async () => {
    const { user } = await navFor(ID.uOperator);
    expect(registry.isAllowed(SCREEN.approvals, user)).toBe(false);
    expect(registry.isAllowed(SCREEN.worklog, user)).toBe(true);
    expect(registry.isAllowed('does.not.exist', user)).toBe(false);
    await expect(get(ID.uOperator, '/approvals/inbox')).rejects.toMatchObject({ status: 403 });
  });
  it('every seeded screen id is registered', () => {
    const ids = new Set<string>();
    db.collection('navigation').all().forEach(n => ids.add(n.screenId));
    ids.forEach(id => expect(registry.has(id)).toBe(true));
  });
});

describe('config-driven', () => {
  it("changing a role's tabs in the navigation collection changes the app tabs, no code change", async () => {
    const before = (await navFor(ID.uAcc)).cfg.tabs.map(t => t.screenId);
    expect(before).toContain(SCREEN.reminders);
    const reminders = db.collection('navigation').where(n => n.placement === 'TAB' && n.screenId === SCREEN.reminders && !!n.roles?.includes('ACCOUNTANT'))[0];
    db.collection('navigation').update(reminders.id, { screenId: SCREEN.approvals });
    // accountant lacks fund.view -> dropped (warned), Home etc remain
    expect((await navFor(ID.uAcc)).cfg.tabs.map(t => t.screenId)).not.toContain(SCREEN.reminders);
    db.collection('navigation').update(reminders.id, { screenId: SCREEN.vehicles, permissions: [] });
    expect((await navFor(ID.uAcc)).cfg.tabs.map(t => t.screenId)).not.toContain(SCREEN.vehicles); // vehicles screen needs permission
  });
  it('unregistered screen ids are skipped, Home is always present', () => {
    const items: NavigationItem[] = [{ id: 'x', screenId: 'nope.screen', labelKey: 'x', icon: 'x', placement: 'TAB', order: 0, permissions: [] }];
    const cfg = buildNavigation(items, { permissions: [] });
    expect(cfg.tabs.map(t => t.screenId)).toEqual([SCREEN.home]);
  });
});

describe('dashboard widgets per role', () => {
  const widgets = async (id: string) => (await get<DashboardWidget[]>(id, '/dashboard/widgets')).map(w => w.dataSource);
  it('MD', async () => {
    expect(await widgets(ID.uMD)).toEqual(['finance.summary.month', 'approvals.pending', 'tracking.alerts.open', 'tracking.vehicles.status', 'finance.vehicle.top5', 'receivables.overdue']);
  });
  it('accountant has no approvals widget; chief does', async () => {
    expect(await widgets(ID.uAcc)).toEqual(['calllist.today', 'receivables.overdue', 'reminders.due']);
    expect(await widgets(ID.uChief)).toEqual(expect.arrayContaining(['approvals.pending', 'calllist.today']));
  });
  it('operator, storekeeper, employee, site', async () => {
    expect(await widgets(ID.uOperator)).toEqual(['worklog.today', 'expense.balance', 'tracking.alerts.mine', 'static']);
    expect(await widgets(ID.uStore)).toEqual(['stock.low', 'po.awaiting', 'transfers.toDispatch', 'transfers.toReceive', 'returnables.overdue']);
    expect(await widgets(ID.uEmployee)).toEqual(['expense.balance', 'payslip.last']);
    expect(await widgets(ID.uSite)).toEqual(['finance.summary.month', 'tracking.vehicles.mine', 'tracking.alerts.open', 'transfers.toReceive', 'gadar.month']);
  });
});
