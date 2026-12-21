import { TransferStatus } from '../models/inventory';

export type TransferAction = 'APPROVE' | 'REJECT' | 'DISPATCH' | 'RECEIVE';

/** The only valid moves. REQUESTED -> APPROVED -> IN_TRANSIT -> COMPLETED, or REQUESTED -> REJECTED. (DISPATCHED = older "dispatched, not yet moving" state.) */
const MACHINE: Record<TransferStatus, Partial<Record<TransferAction, TransferStatus>>> = {
  REQUESTED: { APPROVE: 'APPROVED', REJECT: 'REJECTED' },
  APPROVED: { DISPATCH: 'IN_TRANSIT' },
  DISPATCHED: { RECEIVE: 'COMPLETED' },
  IN_TRANSIT: { RECEIVE: 'COMPLETED' },
  COMPLETED: {},
  REJECTED: {},
};

/** @returns the next status, or null when the action is not allowed in `status`. */
export const nextTransferStatus = (status: TransferStatus, action: TransferAction): TransferStatus | null => MACHINE[status][action] ?? null;
export const canTransfer = (status: TransferStatus, action: TransferAction): boolean => nextTransferStatus(status, action) !== null;

/** Gate pass is valid until issue + N hours; returns hours left (0 when expired). */
export function gatePassState(validUntil: string, now: string): { expired: boolean; hoursLeft: number } {
  const ms = Date.parse(validUntil) - Date.parse(now);
  return { expired: ms <= 0, hoursLeft: Math.max(0, Math.ceil(ms / 3_600_000)) };
}

/** Whole days past the expected date (0 when not late). Dates compared as calendar days. */
export function daysOverdue(expected: string, now: string): number {
  return Math.max(0, Math.floor((Date.parse(now.slice(0, 10)) - Date.parse(expected.slice(0, 10))) / 86_400_000));
}

/** Transfers a storekeeper has to act on: approved from my stores (dispatch) + moving towards my stores (receive). */
export function transferBadge(list: { status: TransferStatus; fromMine: boolean; toMine: boolean }[]): number {
  return list.filter(t => (t.status === 'APPROVED' && t.fromMine) || ((t.status === 'IN_TRANSIT' || t.status === 'DISPATCHED') && t.toMine)).length;
}
