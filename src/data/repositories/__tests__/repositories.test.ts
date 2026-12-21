import { setAdapter } from '@/core/api';
import { MockAdapter } from '@/core/api/adapters/MockAdapter';
import { useSessionStore } from '@/core/session/sessionStore';
import { MockDatabase } from '@/data/mock/db';
import { ID, seedDatabase } from '@/data/mock/seed';
import { repositories as r } from '@/data/repositories';

const as = (id: string | null) => useSessionStore.setState({ userId: id });

beforeEach(async () => {
  const db = new MockDatabase();
  await db.init(seedDatabase);
  setAdapter(new MockAdapter({ db, latencyMs: [0, 0], deterministic: true }));
});
afterAll(() => setAdapter(null));

it('every read method of every repository answers (no path mismatch)', async () => {
  const login = await r.auth.login('9000000001', '1234');
  as(login.user.id);
  expect((await r.auth.me()).id).toBe(login.user.id);
  as(ID.uMD);
  const calls: [string, () => Promise<unknown>][] = [
    ['config', () => r.config.getConfig()], ['nav', () => r.config.getNavigation()], ['widgets', () => r.config.getWidgets()],
    ['form', () => r.config.getForm('expense')], ['master', () => r.config.getMaster('expense-categories')],
    ['fund inbox', () => r.fund.inbox()], ['fund get', () => r.fund.get('fr-37')],
    ['movements', () => r.movement.list()], ['gadars', () => r.gadar.gadars()], ['erections', () => r.gadar.erections()],
    ['vehicles', () => r.history.searchVehicles('crane')], ['vehicle history', () => r.history.vehicleHistory(ID.craneA)],
    ['customers', () => r.history.searchCustomers()], ['customer history', () => r.history.customerHistory(ID.custA)],
    ['finance', () => r.finance.summary()], ['pnl', () => r.finance.vehiclePnL()],
    ['items', () => r.inventory.items({ page: 1, pageSize: 5 })], ['stock', () => r.inventory.stock('item-oilf-01')], ['item history', () => r.inventory.history('item-oilf-01')],
    ['PRs', () => r.inventory.purchaseRequests()], ['POs', () => r.inventory.purchaseOrders('OPEN')], ['PO', () => r.inventory.purchaseOrder('po-2')],
    ['transfers', () => r.transfer.list()], ['fleet', () => r.tracking.fleet()], ['live', () => r.tracking.live(ID.craneA)],
    ['day', () => r.tracking.day(ID.craneA)], ['alerts', () => r.tracking.alerts('OPEN')], ['notifications', () => r.notification.list()],
  ];
  for (const [name, fn] of calls) {
    try {
      await fn();
    } catch (e) {
      throw new Error(name + ': ' + (e as Error).message);
    }
  }
  as(ID.uAcc);
  expect((await r.billing.callList()).length).toBeGreaterThan(0);
  await r.billing.callbacks(); await r.billing.dueReminders();
  as(ID.uOperator);
  expect((await r.work.myAssignments()).length).toBeGreaterThan(0);
  await r.hr.expenseBalance(); await r.hr.myExpenses(); await r.hr.myPayslips(); as(ID.uDriver); await r.hr.myVehicleDocuments();
});

it('repositories surface ApiError (403 for operator on fund inbox)', async () => {
  as(ID.uOperator);
  await expect(r.fund.inbox()).rejects.toMatchObject({ status: 403 });
});
