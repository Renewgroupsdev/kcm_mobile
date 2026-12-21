import { Paise } from '@/domain/models';

export type PnLExpense =
  | { kind: 'GENERAL'; amount: Paise }
  /** Only the interest part of an EMI is an expense; principal reduces the loan. */
  | { kind: 'EMI'; interest: Paise; principal: Paise }
  /** Yearly cost (tax, insurance...). One twelfth is charged to each month. */
  | { kind: 'YEARLY'; amount: Paise }
  /** TDS is not an expense. */
  | { kind: 'TDS'; amount: Paise };

export interface PnLResult { income: Paise; expense: Paise; profit: Paise; isLoss: boolean }

const monthlyExpense = (e: PnLExpense): Paise => {
  switch (e.kind) {
    case 'GENERAL': return e.amount;
    case 'EMI': return e.interest;
    case 'YEARLY': return Math.round(e.amount / 12);
    default: return 0;
  }
};

/** Vehicle monthly P&L. Incomes are taxable values (GST excluded). */
export function vehiclePnL(input: { incomes: Paise[]; expenses: PnLExpense[] }): PnLResult {
  const income = input.incomes.reduce((s, x) => s + x, 0);
  const expense = input.expenses.reduce((s, e) => s + monthlyExpense(e), 0);
  return { income, expense, profit: income - expense, isLoss: income - expense < 0 };
}

/** Product P&L: sale value minus FIFO purchase cost minus extra expenses. */
export function productPnL(input: {
  sales: { qty: number; rate: Paise }[]; fifoCosts: { qty: number; rate: Paise }[]; expenses: Paise;
}): Paise {
  const sale = input.sales.reduce((s, x) => s + x.qty * x.rate, 0);
  const cost = input.fifoCosts.reduce((s, x) => s + x.qty * x.rate, 0);
  return sale - (cost + input.expenses);
}

/** Vehicle sale P&L = sale price - book value - selling expenses. */
export function vehicleSalePnL(input: { salePrice: Paise; bookValue: Paise; sellingExpenses: Paise }): Paise {
  return input.salePrice - input.bookValue - input.sellingExpenses;
}

/** Company P&L = vehicle + product + vehicle-sale profits - office expenses. */
export function companyPnL(input: {
  vehicleProfits: Paise[]; productProfits: Paise[]; saleProfits: Paise[]; officeExpenses: Paise;
}): Paise {
  const sum = (a: Paise[]) => a.reduce((s, x) => s + x, 0);
  return sum(input.vehicleProfits) + sum(input.productProfits) + sum(input.saleProfits) - input.officeExpenses;
}
