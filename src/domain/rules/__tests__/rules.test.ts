import {
  applyDecision, billBalance, billDifference, buildApprovals, calcActualHours, calcOvertimeCharge, calcOvertimeHours,
  canApprove, companyPnL, dedupeKey, engineHours, fuelUsed, InsufficientStockError, inventoryNeedsEway, isDueSoon,
  isFullyApproved, isTaxReminderActive, issueFIFO, litresPerHour, machineryProcess, overdueDays, productPnL, recalcTotal,
  shouldCreate, taxReminderWindow, vehiclePnL, vehicleSalePnL, availableQty,
} from '@/domain/rules';
import { FundRequest, StockLot } from '@/domain/models';

const eway = { minLimitPaise: 5000000, machinerySpecialLimitPaise: 5000000000 };

describe('overtime', () => {
  it('actual / overtime hours', () => {
    expect(calcActualHours('2026-11-05T03:30:00Z', '2026-11-05T12:00:00Z')).toBe(8.5);
    expect(calcOvertimeHours(8.5, 8)).toBe(0.5);
    expect(calcOvertimeHours(7, 8)).toBe(0);
  });
  it('charge: 3,00,000 / 26 / 21 x 10h', () => {
    expect(calcOvertimeCharge(30000000, 10, { divisorDays: 26, divisorHours: 21 })).toBe(549450);
  });
});

describe('billing', () => {
  const bill = { total: 36049000, received: 30000000, tds: 611000, retention: 0, dueDate: '2026-12-10T00:00:00Z' };
  it('Customer A pending = 54,380', () => {
    expect(billBalance(bill)).toEqual({ dueNow: 5438000, retention: 0, tds: 611000, totalPending: 5438000 });
  });
  it('splits retention from due now', () => {
    expect(billBalance({ ...bill, retention: 1000000 })).toMatchObject({ dueNow: 4438000, retention: 1000000 });
  });
  it('stays open after part payment; overdue days', () => {
    expect(overdueDays(bill, '2026-12-17T05:00:00Z')).toBe(7);
    expect(overdueDays({ ...bill, received: 35438000 }, '2026-12-17T05:00:00Z')).toBe(0);
  });
});

describe('fund', () => {
  const wf = [
    { stage: 1, role: 'STORES_APPROVER' as const }, { stage: 2, role: 'PURCHASE_APPROVER' as const },
    { stage: 3, role: 'CHIEF_ACCOUNTANT' as const }, { stage: 4, role: 'MD' as const },
  ];
  const lines = [{ amount: 11225000 }, { amount: 1863100 }];
  const mk = (): FundRequest => ({
    id: 'f1', number: 'FR/2026/0001', date: 'x', siteId: 's', department: 'd', requiredDate: 'x', priority: 'NORMAL',
    lines: [], total: 0, status: 'PENDING', currentStage: 1, approvals: buildApprovals(wf), requestedBy: 'u',
  });
  const user = (stage: number, role: FundRequest['approvals'][0]['roleRequired']) => ({ roles: [role], permissions: [`fund.approve.stage${stage}`] });
  const d = (action: 'APPROVE' | 'REJECT') => ({ action, userId: 'u', at: '2026-12-01T00:00:00Z' });

  it('total recalculation after removing a line', () => {
    expect(recalcTotal(lines)).toBe(13088100);
    expect(recalcTotal(lines.slice(0, 1))).toBe(11225000);
    expect(13088100 - 1863100).toBe(11225000);
  });
  it('4 sequential approvals', () => {
    let r = mk();
    expect(canApprove(user(2, 'PURCHASE_APPROVER'), r)).toBe(false);
    expect(canApprove(user(1, 'STORES_APPROVER'), r)).toBe(true);
    for (let i = 0; i < 4; i++) {
      expect(r.currentStage).toBe(i + 1);
      r = applyDecision(r, d('APPROVE'));
    }
    expect(r.status).toBe('APPROVED');
    expect(isFullyApproved(r)).toBe(true);
    expect(() => applyDecision(r, d('APPROVE'))).toThrow();
  });
  it('reject at any stage stops the chain', () => {
    const r = applyDecision(applyDecision(mk(), d('APPROVE')), d('REJECT'));
    expect(r.status).toBe('REJECTED');
    expect(r.approvals[1].status).toBe('REJECTED');
    expect(r.approvals[2].status).toBe('WAITING');
    expect(isFullyApproved(r)).toBe(false);
  });
});

describe('eway', () => {
  it('machinery', () => {
    expect(machineryProcess(6_00_00_000 * 100, eway)).toBe('SPECIAL');
    expect(machineryProcess(25_00_000 * 100, eway)).toBe('NORMAL');
    expect(machineryProcess(40_000 * 100, eway)).toBe('NONE');
  });
  it('inventory', () => {
    expect(inventoryNeedsEway(80_000 * 100, eway)).toBe(true);
    expect(inventoryNeedsEway(12_000 * 100, eway)).toBe(false);
  });
});

describe('stock FIFO', () => {
  const lots: StockLot[] = [
    { id: 'b', itemId: 'i', storeId: 's', qty: 10, rate: 700, receivedAt: '2026-02-01T00:00:00Z' },
    { id: 'a', itemId: 'i', storeId: 's', qty: 5, rate: 650, receivedAt: '2026-01-01T00:00:00Z' },
    { id: 'x', itemId: 'j', storeId: 's', qty: 99, rate: 1, receivedAt: '2026-01-01T00:00:00Z' },
  ];
  it('oldest first, spans lots, no mutation', () => {
    const r = issueFIFO(lots.slice(0, 2), 8);
    expect(r.consumed).toEqual([{ lotId: 'a', qty: 5, rate: 650 }, { lotId: 'b', qty: 3, rate: 700 }]);
    expect(r.cost).toBe(5 * 650 + 3 * 700);
    expect(lots[0].qty).toBe(10);
  });
  it('never negative', () => {
    expect(() => issueFIFO(lots.slice(0, 2), 16)).toThrow(InsufficientStockError);
    expect(() => issueFIFO([], 1)).toThrow(InsufficientStockError);
  });
  it('availableQty filters by item + store', () => expect(availableQty(lots, 'i', 's')).toBe(15));
});

describe('fuel + engine', () => {
  it('fuel used 70 L, 8.2 L/h, bill diff 15', () => {
    expect(fuelUsed(120, 60, 110)).toBe(70);
    expect(litresPerHour(70, 8.5)).toBe(8.2);
    expect(litresPerHour(70, 0)).toBe(0);
    expect(billDifference(75, 60, 2)).toBe(15);
    expect(billDifference(61, 60, 2)).toBe(0);
  });
  it('engine hours 8.5', () => {
    expect(engineHours([
      { on: '2026-11-05T03:30:00Z', off: '2026-11-05T07:30:00Z' },
      { on: '2026-11-05T08:30:00Z', off: '2026-11-05T13:00:00Z' },
    ])).toBe(8.5);
  });
});

describe('P&L (paise)', () => {
  it('Crane A Nov 2026 = 80,500', () => {
    const r = vehiclePnL({
      incomes: [30550000],
      expenses: [
        { kind: 'GENERAL', amount: 16500000 },
        { kind: 'EMI', interest: 3000000, principal: 4000000 },
        { kind: 'YEARLY', amount: 36000000 },
        { kind: 'TDS', amount: 611000 },
      ],
    });
    expect(r).toEqual({ income: 30550000, expense: 22500000, profit: 8050000, isLoss: false });
    expect(vehiclePnL({ incomes: [100], expenses: [{ kind: 'GENERAL', amount: 500 }] }).isLoss).toBe(true);
  });
  it('product 4,000 / sale 1,30,000 / company 1,34,500', () => {
    const product = productPnL({ sales: [{ qty: 20, rate: 90000 }], fifoCosts: [{ qty: 20, rate: 65000 }], expenses: 100000 });
    expect(product).toBe(400000);
    const sale = vehicleSalePnL({ salePrice: 120000000, bookValue: 105000000, sellingExpenses: 2000000 });
    expect(sale).toBe(13000000);
    expect(companyPnL({ vehicleProfits: [8050000], productProfits: [product], saleProfits: [sale], officeExpenses: 8000000 })).toBe(13450000);
  });
});

describe('reminders + alerts', () => {
  const cfg = { periodDays: 45, fromDay: 30, toDay: 40 };
  const start = '2026-10-01T00:00:00Z';
  it('tax window day 30..40 of 45', () => {
    const w = taxReminderWindow(start, cfg);
    expect(w.from.slice(0, 10)).toBe('2026-10-31');
    expect(w.to.slice(0, 10)).toBe('2026-11-10');
    expect(w.dueOn.slice(0, 10)).toBe('2026-11-15');
    expect(isTaxReminderActive(start, cfg, '2026-10-30T10:00:00Z')).toBe(false);
    expect(isTaxReminderActive(start, cfg, '2026-10-31T10:00:00Z')).toBe(true);
    expect(isTaxReminderActive(start, cfg, '2026-11-10T10:00:00Z')).toBe(true);
    expect(isTaxReminderActive(start, cfg, '2026-11-11T10:00:00Z')).toBe(false);
  });
  it('isDueSoon', () => {
    expect(isDueSoon('2026-12-25T00:00:00Z', 15, '2026-12-17T05:00:00Z')).toBe(true);
    expect(isDueSoon('2027-02-25T00:00:00Z', 15, '2026-12-17T05:00:00Z')).toBe(false);
    expect(isDueSoon('2026-12-01T00:00:00Z', 15, '2026-12-17T05:00:00Z')).toBe(true);
  });
  it('dedupe', () => {
    const key = dedupeKey({ vehicleId: 'v1', type: 'LEFT_SITE', eventWindowStart: '2026-12-17T10:50:00Z' });
    expect(key).toBe('v1:LEFT_SITE:2026-12-17T10:50:00Z');
    expect(shouldCreate([{ dedupeKey: key }], { dedupeKey: key })).toBe(false);
    expect(shouldCreate([{ dedupeKey: key }], { dedupeKey: 'other' })).toBe(true);
  });
});
