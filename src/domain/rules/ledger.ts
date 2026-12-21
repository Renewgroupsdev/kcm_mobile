import { Paise } from '@/domain/models';

export interface LedgerLine { debit: Paise; credit: Paise }
export type WithBalance<T> = T & { balance: Paise; side: 'Dr' | 'Cr' | '' };

/** Dr minus Cr. Positive = debit balance. */
export const sideOf = (balance: Paise): 'Dr' | 'Cr' | '' => (balance > 0 ? 'Dr' : balance < 0 ? 'Cr' : '');

/** Running balance after each line (Dr positive, Cr negative), starting from an opening balance. */
export function withRunningBalance<T extends LedgerLine>(rows: T[], opening: Paise = 0): WithBalance<T>[] {
  let bal = opening;
  return rows.map(r => {
    bal += r.debit - r.credit;
    return { ...r, balance: bal, side: sideOf(bal) };
  });
}

export const closingBalance = (rows: LedgerLine[], opening: Paise = 0): Paise => rows.reduce((b, r) => b + r.debit - r.credit, opening);

/** Percentage change from `prev` to `cur` (null when prev is 0). */
export function deltaPct(cur: Paise, prev: Paise): number | null {
  return prev === 0 ? null : Math.round(((cur - prev) / Math.abs(prev)) * 1000) / 10;
}
