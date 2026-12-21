import { MockDatabase } from '../db';
import { Bill, FollowUpCall, LedgerEntry, Receipt } from '@/domain/models';
import { ID } from './ids';
import { at, day, on, rs } from './helpers';

interface Row { no: number; cust: string; site: string; taxable: number; due: number; recv: number; retention?: number; fixed?: boolean }

const rows: Row[] = [
  { no: 101, cust: ID.custA, site: ID.site1, taxable: 305_500, due: 0, recv: 0, fixed: true }, // doc example, handled below
  { no: 102, cust: ID.custB, site: ID.site2, taxable: 250_000, due: -62, recv: 0, retention: 12_500 },
  { no: 103, cust: ID.custC, site: ID.site3, taxable: 410_000, due: -22, recv: 0.5 },
  { no: 104, cust: ID.custD, site: ID.site1, taxable: 180_000, due: -5, recv: 0 },
  { no: 105, cust: ID.custE, site: ID.site2, taxable: 120_000, due: 10, recv: 0 },
  { no: 106, cust: ID.custA, site: ID.site1, taxable: 360_000, due: -20, recv: 0, retention: 36_000 },
  { no: 107, cust: ID.custB, site: ID.site2, taxable: 150_000, due: -33, recv: 0.6 },
  { no: 108, cust: ID.custC, site: ID.site3, taxable: 520_000, due: -70, recv: 1 },
  { no: 109, cust: ID.custD, site: ID.site1, taxable: 210_000, due: -50, recv: 1 },
  { no: 110, cust: ID.custE, site: ID.site2, taxable: 95_000, due: -40, recv: 1 },
  { no: 111, cust: ID.custB, site: ID.site2, taxable: 330_000, due: -80, recv: 1 },
  { no: 112, cust: ID.custA, site: ID.site1, taxable: 275_000, due: 25, recv: 0 },
  { no: 113, cust: ID.custC, site: ID.site3, taxable: 140_000, due: -9, recv: 0.3 },
  { no: 114, cust: ID.custD, site: ID.site1, taxable: 225_000, due: -45, recv: 0 },
  { no: 115, cust: ID.custE, site: ID.site2, taxable: 80_000, due: -15, recv: 0 },
  { no: 116, cust: ID.custB, site: ID.site2, taxable: 190_000, due: 3, recv: 0 },
];

/** Bills, receipts, follow-up calls and customer ledger entries. */
export function seedBilling(db: MockDatabase): void {
  const bills: Bill[] = [];
  const receipts: Receipt[] = [];
  const ledger: LedgerEntry[] = [];

  for (const r of rows) {
    const taxable = rs(r.taxable);
    const gst = Math.round(taxable * 0.18);
    const total = taxable + gst;
    let received = 0;
    let tds = 0;
    let retention = rs(r.retention ?? 0);
    let date = at('00:00', r.due - 30);
    let dueDate = at('00:00', r.due);
    if (r.fixed) {
      // Doc example: bill 3,60,490 – receipt 3,00,000 – TDS 6,110 = 54,380 pending. Open since 10 Dec.
      received = rs(300_000);
      tds = rs(6_110);
      date = on(2026, 11, 30);
      dueDate = on(2026, 12, 10);
    } else if (r.recv >= 1) {
      tds = Math.round(taxable * 0.02);
      received = total - tds;
      retention = 0;
    } else if (r.recv > 0) {
      received = Math.round(total * r.recv);
    }
    const pending = total - received - tds;
    const id = `bill-${r.no}`;
    bills.push({
      id, number: `KCM/INV/2026/${String(r.no).padStart(4, '0')}`, date, customerId: r.cust, siteId: r.site, workOrderId: undefined,
      taxable, gst, total, retention, tds, received, dueDate, status: pending <= 0 ? 'PAID' : 'OPEN',
    });
    ledger.push({ id: `led-b-${r.no}`, kind: 'CUSTOMER', partyId: r.cust, date, description: `Invoice ${r.no}`, debit: total, credit: 0 });
    if (received > 0 || tds > 0) {
      const rd = r.fixed ? on(2026, 12, 10) : at('00:00', Math.min(r.due + 3, -1));
      receipts.push({ id: `rec-${r.no}`, billId: id, customerId: r.cust, date: rd, amount: received, tds, mode: 'NEFT' });
      ledger.push({ id: `led-r-${r.no}`, kind: 'CUSTOMER', partyId: r.cust, date: rd, description: `Receipt for invoice ${r.no} (TDS ${tds / 100})`, debit: 0, credit: received + tds });
    }
  }
  db.collection('bills').insertMany(bills);
  db.collection('receipts').insertMany(receipts);

  const call = (n: number, billNo: number, cust: string, off: number, result: FollowUpCall['result'], remark: string, extra: Partial<FollowUpCall> = {}): FollowUpCall => ({
    id: `call-${n}`, billId: `bill-${billNo}`, customerId: cust, calledAt: at('11:00', off), result, remark, byUserId: ID.uAcc, ...extra,
  });
  db.collection('calls').insertMany([
    call(1, 101, ID.custA, -9, 'PROMISED', 'Part payment received; balance after TDS certificate', { promisedDate: day(-3), promisedAmount: rs(54_380) }), // missed promise
    call(2, 101, ID.custA, -3, 'NO_ANSWER', 'Phone not reachable', { callbackAt: at('16:00', -2) }),
    call(3, 102, ID.custB, -30, 'DISPUTE', 'Disputes 2 days of idle charges'),
    call(4, 102, ID.custB, -12, 'PROMISED', 'Will pay after MD meeting', { promisedDate: day(2), promisedAmount: rs(250_000) }),
    call(5, 103, ID.custC, -10, 'CALL_LATER', 'Accounts head on leave', { callbackAt: at('10:30', 1) }),
    call(6, 106, ID.custA, -6, 'PROMISED', 'Cheque ready on Friday', { promisedDate: day(3), promisedAmount: rs(200_000) }),
    call(7, 114, ID.custD, -14, 'PROMISED', 'Will transfer by weekend', { promisedDate: day(-7), promisedAmount: rs(225_000) }), // missed promise
    call(8, 114, ID.custD, -1, 'NO_ANSWER', 'Rang twice, no answer', { callbackAt: at('09:30', 0) }),
    call(9, 107, ID.custB, -4, 'PROMISED', 'Balance next week', { promisedDate: day(5), promisedAmount: rs(60_000) }),
  ]);
  db.setSequence('INV', 2026, 116);

  // Other ledgers (doc section 4.7): vendor, income, expense, loan, bank, cash, tax. Nov 2026 is the doc's reference month.
  const e = (id: string, kind: LedgerEntry['kind'], partyId: string, date: string, description: string, debit: number, credit: number, extra: Partial<LedgerEntry> = {}): LedgerEntry =>
    ({ id, kind, partyId, date, description, debit: rs(debit), credit: rs(credit), ...extra });
  const n = (d: number) => on(2026, 11, d);
  const crane = { vehicleId: ID.craneA };
  const more: LedgerEntry[] = [
    // Vendors. Vendor B (Sri Balaji Spares) ends at 9,500 Cr.
    e('led-v1', 'VENDOR', 'ven-tyre', day(-20), 'Tyres – PO 1', 0, 62_000),
    e('led-v2', 'VENDOR', 'ven-tyre', day(-8), 'Payment', 30_000, 0),
    e('led-v3', 'VENDOR', 'ven-spares', day(-15), 'Filters & hoses', 0, 31_250),
    e('led-v4', 'VENDOR', 'ven-spares', day(-6), 'Payment', 21_750, 0),
    // Crane A Nov 2026: income 3,05,500; expenses 80,000 diesel + 45,000 operator + 25,000 service + 10,000 toll + 5,000 food + 30,000 EMI interest + 30,000 (yearly 3,60,000 / 12) = 2,25,000.
    e('led-i1', 'INCOME', ID.craneA, n(30), 'Crane A hire – Nov 2026', 0, 305_500, { ...crane, category: 'HIRE' }),
    e('led-e1', 'EXPENSE', ID.craneA, n(10), 'Diesel – IOCL bunk', 50_000, 0, { ...crane, category: 'DIESEL' }),
    e('led-e1b', 'EXPENSE', ID.craneA, n(22), 'Diesel – IOCL bunk', 30_000, 0, { ...crane, category: 'DIESEL' }),
    e('led-e1c', 'EXPENSE', ID.craneA, n(30), 'Operator salary', 45_000, 0, { ...crane, category: 'SALARY' }),
    e('led-e1d', 'EXPENSE', ID.craneA, n(18), 'Service & spares', 25_000, 0, { ...crane, category: 'SERVICE' }),
    e('led-e1e', 'EXPENSE', ID.craneA, n(12), 'Toll & transport', 10_000, 0, { ...crane, category: 'TOLL' }),
    e('led-e1f', 'EXPENSE', ID.craneA, n(15), 'Site food / allowance', 5_000, 0, { ...crane, category: 'FOOD' }),
    e('led-e2', 'EXPENSE', ID.craneA, n(5), 'EMI interest', 30_000, 0, { ...crane, category: 'EMI_INTEREST' }),
    e('led-e3', 'EXPENSE', ID.craneA, on(2026, 1, 1), 'Yearly insurance + tax + fitness (charged 1/12 per month)', 360_000, 0, { ...crane, category: 'YEARLY' }),
    // Loan: 9,90,000 taken, 40,000 principal repaid = 9,50,000 Cr.
    e('led-l0', 'LOAN', 'loan-crane-a', on(2026, 1, 10), 'Loan disbursed', 0, 990_000, crane),
    e('led-l1', 'LOAN', 'loan-crane-a', n(5), 'EMI paid – principal part', 40_000, 0, crane),
    // Product trading: profit 4,000 (FIFO cost). Vehicle sale: 4,50,000 - book value 3,20,000 = 1,30,000.
    e('led-p1', 'INCOME', 'product', n(20), 'Product sales – Nov 2026', 0, 24_000, { category: 'PRODUCT_SALE' }),
    e('led-p2', 'EXPENSE', 'product', n(20), 'Product cost (FIFO) – Nov 2026', 20_000, 0, { category: 'PRODUCT_COST' }),
    e('led-s1', 'INCOME', 'vehicle-sale', n(25), 'Sale of old Poclain', 0, 450_000, { category: 'VEHICLE_SALE' }),
    e('led-s2', 'EXPENSE', 'vehicle-sale', n(25), 'Book value of sold vehicle', 320_000, 0, { category: 'VEHICLE_BOOK' }),
    // Office expenses 80,000.
    e('led-o1', 'EXPENSE', 'office', n(30), 'Office salary', 50_000, 0, { category: 'OFFICE_SALARY' }),
    e('led-o2', 'EXPENSE', 'office', n(28), 'Office rent', 20_000, 0, { category: 'OFFICE_RENT' }),
    e('led-o3', 'EXPENSE', 'office', n(27), 'Electricity, tea, stationery', 10_000, 0, { category: 'OFFICE_OTHER' }),
    // Bank, cash, GST, TDS, retention.
    e('led-b1', 'BANK', 'main', n(2), 'Opening / customer receipt', 300_000, 0),
    e('led-b2', 'BANK', 'main', n(8), 'Vendor payment', 0, 30_000),
    e('led-b3', 'BANK', 'main', n(12), 'EMI paid', 0, 70_000),
    e('led-c1', 'CASH', 'main', n(3), 'Cash withdrawn', 50_000, 0),
    e('led-c2', 'CASH', 'main', n(14), 'Site petty cash', 0, 12_000),
    e('led-g1', 'GST', 'output', n(30), 'GST on Nov invoices (not income)', 0, 64_800),
    e('led-g2', 'GST', 'output', n(20), 'GST input on purchases', 8_100, 0),
    e('led-t1', 'TDS', 'receivable', n(10), 'TDS deducted by customer (not an expense)', 6_110, 0),
    e('led-r1', 'RETENTION', ID.custB, n(15), 'Retention held by Customer B', 12_500, 0),
  ];
  db.collection('ledger').insertMany([...ledger, ...more]);
}
