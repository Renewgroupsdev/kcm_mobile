import { daysBetween } from '@/core/utils/date';
import { FundLine, FundRequest, MachineryMovement, MovementStatus, Paise } from '@/domain/models';
import { recalcTotal } from './fund';

/** Stored total differs from the sum of lines (the ₹1,30,881 vs ₹1,12,250 problem). */
export function totalMismatch(req: Pick<FundRequest, 'lines' | 'total'>): { stored: Paise; calculated: Paise } | null {
  const calculated = recalcTotal(req.lines);
  return calculated === req.total ? null : { stored: req.total, calculated };
}

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');

/** Payee name differs from the account-holder name on the bank proof ("United Tyres" vs "United Tyes"). */
export function payeeMismatch(line: Pick<FundLine, 'payeeName' | 'accountHolderName'>): boolean {
  return !!line.accountHolderName && norm(line.accountHolderName) !== norm(line.payeeName);
}

/** "XXXXXX6789": all but the last 4 digits hidden. */
export function maskAccount(accountNo: string): string {
  return accountNo.length <= 4 ? accountNo : `${'X'.repeat(accountNo.length - 4)}${accountNo.slice(-4)}`;
}

/** Whole days an item has been waiting (amber above 1 day). */
export function waitingDays(since: string, now: string): number {
  return Math.max(0, daysBetween(since, now));
}

/** Movement lifecycle: SPECIAL needs MD approval before it can move. */
export function movementStatus(m: Pick<MachineryMovement, 'process' | 'mdApproval' | 'arrival'>): MovementStatus {
  if (m.arrival) {
    return 'ARRIVED';
  }
  if (m.process === 'SPECIAL') {
    if (m.mdApproval?.status === 'REJECTED') {
      return 'REJECTED';
    }
    if (m.mdApproval?.status !== 'APPROVED') {
      return 'AWAITING_APPROVAL';
    }
  }
  return 'IN_TRANSIT';
}

/** Hours left until the e-way bill expires (negative = expired). */
export function ewayHoursLeft(validUntil: string, now: string): number {
  return (Date.parse(validUntil) - Date.parse(now)) / 3_600_000;
}
