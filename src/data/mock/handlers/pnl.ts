import dayjs from 'dayjs';
import { istDate } from '@/core/utils/date';
import { companyPnL, PnLExpense, productPnL, vehiclePnL, vehicleSalePnL } from '@/domain/rules';
import { LedgerEntry, Paise } from '@/domain/models';
import { MockDatabase } from '../db';

export interface Range { from: string; to: string }

/** "YYYY-MM" list covered by a range. */
export function monthsIn(r: Range): string[] {
  const out: string[] = [];
  let m = dayjs(`${r.from.slice(0, 7)}-01`);
  const end = dayjs(`${r.to.slice(0, 7)}-01`);
  while (!m.isAfter(end)) {
    out.push(m.format('YYYY-MM'));
    m = m.add(1, 'month');
  }
  return out;
}

export const monthRange = (month: string): Range => ({ from: `${month}-01`, to: dayjs(`${month}-01`).endOf('month').format('YYYY-MM-DD') });
export const inRange = (iso: string, r: Range): boolean => istDate(iso) >= r.from && istDate(iso) <= r.to;

/** Normalises ?month / ?from&to query into a range (default: current month). */
export function rangeOf(q: { month?: unknown; from?: unknown; to?: unknown }, now: string): Range {
  const d = /^\d{4}-\d{2}-\d{2}/;
  if (typeof q.from === 'string' && typeof q.to === 'string' && d.test(q.from) && d.test(q.to)) {
    return { from: q.from.slice(0, 10), to: q.to.slice(0, 10) };
  }
  return monthRange(typeof q.month === 'string' && /^\d{4}-\d{2}$/.test(q.month) ? q.month : istDate(now).slice(0, 7));
}

export interface VehicleRangePnL { income: Paise; expense: Paise; profit: Paise; isLoss: boolean; incomeRows: { category: string; amount: Paise }[]; expenseRows: { category: string; amount: Paise }[] }

const add = (m: Map<string, number>, k: string, v: number) => m.set(k, (m.get(k) ?? 0) + v);

/** Vehicle P&L in a range: GST/TDS excluded, only EMI interest, yearly costs charged 1/12 per month in the range. */
export function vehicleRangePnL(db: MockDatabase, vehicleId: string, r: Range): VehicleRangePnL {
  const entries = db.collection('ledger').where(l => l.vehicleId === vehicleId && (l.kind === 'INCOME' || l.kind === 'EXPENSE'));
  const incomeRows = new Map<string, number>();
  const expenseRows = new Map<string, number>();
  const incomes: Paise[] = [];
  const expenses: PnLExpense[] = [];
  const months = monthsIn(r);
  entries.forEach(l => {
    if (l.kind === 'INCOME') {
      if (inRange(l.date, r)) {
        incomes.push(l.credit);
        add(incomeRows, l.category ?? 'HIRE', l.credit);
      }
    } else if (l.category === 'YEARLY') {
      const n = months.filter(m => m.slice(0, 4) === l.date.slice(0, 4)).length;
      for (let i = 0; i < n; i++) {
        expenses.push({ kind: 'YEARLY', amount: l.debit });
      }
      add(expenseRows, 'YEARLY', Math.round((l.debit / 12) * n));
    } else if (inRange(l.date, r)) {
      expenses.push(l.category === 'EMI_INTEREST' ? { kind: 'EMI', interest: l.debit, principal: 0 } : { kind: 'GENERAL', amount: l.debit });
      add(expenseRows, l.category ?? 'OTHER', l.debit);
    }
  });
  const p = vehiclePnL({ incomes, expenses });
  const rows = (m: Map<string, number>) => Array.from(m.entries()).map(([category, amount]) => ({ category, amount }));
  return { ...p, incomeRows: rows(incomeRows), expenseRows: rows(expenseRows) };
}

const sumBy = (rows: LedgerEntry[], cat: string, side: 'debit' | 'credit') => rows.filter(l => l.category === cat).reduce((s, l) => s + l[side], 0);

export interface CompanyPnL {
  income: Paise; expense: Paise; profit: Paise; vehicleProfit: Paise;
  breakdown: {
    income: { hire: Paise; productSales: Paise; vehicleSaleProfit: Paise };
    expense: { vehicle: Paise; productCost: Paise; officeSalary: Paise; rent: Paise; other: Paise };
  };
  perVehicle: ({ vehicleId: string; vehicleName: string } & VehicleRangePnL)[];
}

/** Company P&L (doc 4.6): vehicle + product + vehicle-sale profit - office expenses. */
export function companyRangePnL(db: MockDatabase, r: Range): CompanyPnL {
  const perVehicle = db.collection('vehicles').all().map(v => ({ vehicleId: v.id, vehicleName: v.name, ...vehicleRangePnL(db, v.id, r) }));
  const rows = db.collection('ledger').where(l => !l.vehicleId && inRange(l.date, r));
  const productSales = sumBy(rows, 'PRODUCT_SALE', 'credit');
  const productCost = sumBy(rows, 'PRODUCT_COST', 'debit') + sumBy(rows, 'PRODUCT_TRANSPORT', 'debit');
  const sale = vehicleSalePnL({ salePrice: sumBy(rows, 'VEHICLE_SALE', 'credit'), bookValue: sumBy(rows, 'VEHICLE_BOOK', 'debit'), sellingExpenses: sumBy(rows, 'VEHICLE_SELLING', 'debit') });
  const office = { salary: sumBy(rows, 'OFFICE_SALARY', 'debit'), rent: sumBy(rows, 'OFFICE_RENT', 'debit'), other: sumBy(rows, 'OFFICE_OTHER', 'debit') };
  const officeExpenses = office.salary + office.rent + office.other;
  const vehicleProfit = perVehicle.reduce((s, p) => s + p.profit, 0);
  const productProfit = productPnL({ sales: [{ qty: 1, rate: productSales }], fifoCosts: [{ qty: 1, rate: productCost }], expenses: 0 });
  const hire = perVehicle.reduce((s, p) => s + p.income, 0);
  const vehicleExpense = perVehicle.reduce((s, p) => s + p.expense, 0);
  return {
    income: hire + productSales + sale, expense: vehicleExpense + productCost + officeExpenses, vehicleProfit,
    profit: companyPnL({ vehicleProfits: perVehicle.map(p => p.profit), productProfits: [productProfit], saleProfits: [sale], officeExpenses }),
    breakdown: { income: { hire, productSales, vehicleSaleProfit: sale }, expense: { vehicle: vehicleExpense, productCost, officeSalary: office.salary, rent: office.rent, other: office.other } },
    perVehicle,
  };
}

/** Same month in the previous year / the previous month of a range's first month. */
export const shiftRange = (r: Range, n: number, unit: 'month' | 'year'): Range => {
  const f = dayjs(r.from).subtract(n, unit);
  const t = dayjs(r.to).subtract(n, unit);
  return { from: f.format('YYYY-MM-DD'), to: unit === 'month' && dayjs(r.to).isSame(dayjs(r.to).endOf('month'), 'day') ? f.endOf('month').format('YYYY-MM-DD') : t.format('YYYY-MM-DD') };
};
