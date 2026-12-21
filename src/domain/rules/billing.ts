import { daysBetween } from '@/core/utils/date';
import { Bill, ISODate, Paise } from '@/domain/models';

export interface BillBalance { dueNow: Paise; retention: Paise; tds: Paise; totalPending: Paise }

/**
 * Bill balance split in three: due now, retention (held), TDS (already deducted).
 * totalPending = total - received - tds. Bill stays open until totalPending = 0.
 */
export function billBalance(bill: Pick<Bill, 'total' | 'received' | 'tds' | 'retention'>): BillBalance {
  const totalPending = Math.max(0, bill.total - bill.received - bill.tds);
  const retention = Math.min(bill.retention, totalPending);
  return { dueNow: totalPending - retention, retention, tds: bill.tds, totalPending };
}

/** Days past due date (0 when not due yet or fully paid). */
export function overdueDays(bill: Pick<Bill, 'total' | 'received' | 'tds' | 'dueDate'>, todayISO: ISODate): number {
  if (billBalance({ ...bill, retention: 0 }).totalPending <= 0) {
    return 0;
  }
  return Math.max(0, daysBetween(bill.dueDate, todayISO));
}
