import { MockAdapter } from '@/core/api/adapters/MockAdapter';
import { ApiError } from '@/core/api/errors';
import { MockDatabase } from '@/data/mock/db';
import { ID, seedDatabase } from '@/data/mock/seed';
import {
  CustomerSearchItem, CustomerSitesTab, FinanceDashboard, LedgerInfo, LedgerStatement, VehicleOverviewTab, VehiclePnLDetail, VehicleSearchItem, VehicleSitesTab,
} from '@/domain/models/history';
import { closingBalance, deltaPct, sideOf, withRunningBalance } from '@/domain/rules';

let db: MockDatabase;
let server: MockAdapter;
const as = (userId: string) => ({ get: <T>(p: string, q?: Record<string, string>) => server.request<T>('GET', p, { userId, query: q }) });
const fail = async (p: Promise<unknown>): Promise<ApiError> => {
  try { await p; } catch (e) { return e as ApiError; }
  throw new Error('expected failure');
};
beforeEach(async () => {
  db = new MockDatabase();
  await db.init(seedDatabase);
  server = new MockAdapter({ db, latencyMs: [0, 0], deterministic: true });
});
const NOV = { month: '2026-11' };

describe('ledger rules', () => {
  it('running balance with Dr/Cr', () => {
    const rows = withRunningBalance([{ debit: 100, credit: 0 }, { debit: 0, credit: 250 }]);
    expect(rows.map(r => [r.balance, r.side])).toEqual([[100, 'Dr'], [-150, 'Cr']]);
    expect(closingBalance(rows, 50)).toBe(-100);
    expect(sideOf(0)).toBe('');
    expect(deltaPct(150, 100)).toBe(50);
    expect(deltaPct(5, 0)).toBeNull();
  });
});

describe('vehicle search + history', () => {
  it('finds registered and non-registered vehicles by reg no., chassis digits or name', async () => {
    const md = as(ID.uMD);
    expect((await md.get<VehicleSearchItem[]>('/vehicles', { search: 'TN' })).length).toBeGreaterThan(0);
    const crane = await md.get<VehicleSearchItem[]>('/vehicles', { search: 'Crane' });
    expect(crane.length).toBeGreaterThan(1);
    const all = await md.get<VehicleSearchItem[]>('/vehicles');
    const unreg = all.find(v => !v.isRegistered) as VehicleSearchItem;
    expect(unreg).toBeDefined();
    expect((await md.get<VehicleSearchItem[]>('/vehicles', { search: unreg.chassisNo.slice(-4) })).some(v => v.id === unreg.id)).toBe(true);
    expect((await md.get<VehicleSearchItem[]>('/vehicles', { type: 'JCB' })).every(v => v.type === 'JCB')).toBe(true);
  });
  it('Crane A: Project site 1, Customer A, operator Selvam; Nov 2026 income 3,05,500 / expenses 2,25,000 / profit 80,500', async () => {
    const md = as(ID.uMD);
    const ov = await md.get<VehicleOverviewTab>(`/vehicles/${ID.craneA}/history`, { tab: 'overview', ...NOV });
    expect(ov.present.siteName).toContain('Project site 1');
    expect(ov.present.customerName).toContain('Customer A');
    expect(ov.present.operatorName).toBe('Selvam');
    expect(ov.kpis).toMatchObject({ income: 30_550_000, expense: 22_500_000, profit: 8_050_000, isLoss: false });
    const fin = await md.get<VehiclePnLDetail>(`/finance/vehicle-pnl/${ID.craneA}`, NOV);
    expect([fin.income, fin.expense, fin.profit]).toEqual([30_550_000, 22_500_000, 8_050_000]);
    expect(fin.months).toHaveLength(6);
    const sites = await md.get<VehicleSitesTab>(`/vehicles/${ID.craneA}/history`, { tab: 'sites' });
    expect(sites.rows[0].customerName).toContain('Customer A');
    expect(sites.rows[0].billed).toBeDefined();
  });
  it('site in-charge: no amount fields anywhere, no finance', async () => {
    const si = as(ID.uSite);
    const ov = await si.get<VehicleOverviewTab>(`/vehicles/${ID.craneA}/history`, { tab: 'overview', ...NOV });
    expect(ov.kpis.income).toBeUndefined();
    expect(ov.kpis.profit).toBeUndefined();
    const sites = await si.get<VehicleSitesTab>(`/vehicles/${ID.craneA}/history`, { tab: 'sites' });
    expect(sites.rows.length).toBeGreaterThan(0);
    expect(JSON.stringify(sites)).not.toMatch(/"(billed|received|pending)"/);
    const svc = await si.get<object>(`/vehicles/${ID.craneA}/history`, { tab: 'service' });
    expect(JSON.stringify(svc)).not.toMatch(/"(amount|principal|interest)"/);
    const ex = await si.get<object>(`/vehicles/${ID.craneA}/history`, { tab: 'expenses' });
    expect(JSON.stringify(ex)).not.toMatch(/"(amount|total)"/);
    expect((await fail(si.get(`/finance/vehicle-pnl/${ID.craneA}`, NOV))).status).toBe(403);
    expect((await fail(si.get('/finance/summary', NOV))).status).toBe(403);
    expect((await fail(si.get('/ledgers'))).status).toBe(403);
  });
});

describe('customer history', () => {
  it('Customer A tree: site 1 -> Crane A -> totals; calls show promises; search by GSTIN / site / phone', async () => {
    const acc = as(ID.uAcc);
    const t = await acc.get<CustomerSitesTab>(`/customers/${ID.custA}/history`, { tab: 'sites' });
    const s1 = t.running[0];
    expect(s1.name).toContain('Project site 1');
    expect(s1.vehicles.some(v => v.name === 'Crane A')).toBe(true);
    expect(s1.totals?.billed).toBeGreaterThan(0);
    expect(s1.gadar.length).toBeGreaterThan(0);
    const calls = await acc.get<{ calls: { result: string; missed: boolean }[] }>(`/customers/${ID.custA}/history`, { tab: 'calls' });
    expect(calls.calls.some(c => c.result === 'PROMISED')).toBe(true);
    expect(calls.calls.some(c => c.missed)).toBe(true);
    const gstin = db.collection('customers').get(ID.custA)?.gstin as string;
    expect((await acc.get<CustomerSearchItem[]>('/customers', { search: gstin })).map(c => c.id)).toContain(ID.custA);
    expect((await acc.get<CustomerSearchItem[]>('/customers', { search: 'Oragadam' })).map(c => c.id)).toContain(ID.custA);
    const si = await as(ID.uSite).get<CustomerSearchItem[]>('/customers');
    expect(si.every(c => c.totalPending === undefined)).toBe(true);
  });
});

describe('profit + ledgers', () => {
  it('company P&L Nov 2026 = 1,34,500 with the doc breakdown', async () => {
    const f = await as(ID.uMD).get<FinanceDashboard>('/finance/summary', NOV);
    expect(f.profit).toBe(13_450_000);
    expect(f.breakdown.income).toEqual({ hire: 30_550_000, productSales: 2_400_000, vehicleSaleProfit: 13_000_000 });
    expect(f.breakdown.expense).toEqual({ vehicle: 22_500_000, productCost: 2_000_000, officeSalary: 5_000_000, rent: 2_000_000, other: 1_000_000 });
    expect(f.income - f.expense).toBe(f.profit);
    // Oct has no income but the yearly cost still charges 1/12: a 30,000 loss
    expect(f.compare.prevMonth.profit).toBe(-3_000_000);
    expect(f.compare.prevMonth.deltaPct).toBe(548.3);
  });
  it('any two dates work as a range', async () => {
    const f = await as(ID.uMD).get<FinanceDashboard>('/finance/summary', { from: '2026-11-01', to: '2026-11-30' });
    expect(f.profit).toBe(13_450_000);
  });
  it('ledgers end with the doc 4.7 balances', async () => {
    const md = as(ID.uMD);
    const list = await md.get<LedgerInfo[]>('/ledgers');
    const closing = async (id: string) => (await md.get<LedgerStatement>(`/ledgers/${id}/entries`)).closing;
    expect(list.find(l => l.id === `EXPENSE:${ID.craneA}:DIESEL`)).toMatchObject({ balance: 8_000_000, side: 'Dr' });
    expect(await closing(`EXPENSE:${ID.craneA}:DIESEL`)).toBe(8_000_000);
    expect(list.find(l => l.id === 'VENDOR:ven-spares')).toMatchObject({ balance: 950_000, side: 'Cr' });
    expect(list.find(l => l.id === 'LOAN:loan-crane-a')).toMatchObject({ balance: 95_000_000, side: 'Cr' });
    const st = await md.get<LedgerStatement>('/ledgers/LOAN:loan-crane-a/entries');
    expect(st.rows.at(-1)).toMatchObject({ balance: -95_000_000, side: 'Cr' });
    // date range: opening balance = everything before
    const ranged = await md.get<LedgerStatement>('/ledgers/LOAN:loan-crane-a/entries', { from: '2026-11-01', to: '2026-11-30' });
    expect(ranged.opening).toBe(-99_000_000);
    expect(ranged.closing).toBe(-95_000_000);
    expect((await md.get<LedgerInfo[]>('/ledgers', { type: 'BANK' })).every(l => l.kind === 'BANK')).toBe(true);
  });
  it('site/customer profit and "no income" vehicles', async () => {
    const md = as(ID.uMD);
    const sites = await md.get<{ siteId: string; profit: number }[]>('/finance/site-pnl', NOV);
    expect(sites.reduce((s, x) => s + x.profit, 0)).toBe(8_050_000);
    const all = await md.get<{ vehicleId: string; income: number }[]>('/finance/vehicle-pnl', { ...NOV, all: '1' });
    expect(all.some(v => v.income === 0)).toBe(true);
  });
});
