import { ID, ISODate, Paise } from './common';

export type LedgerKind = 'CUSTOMER' | 'VENDOR' | 'INCOME' | 'EXPENSE' | 'LOAN' | 'BANK' | 'CASH' | 'GST' | 'TDS' | 'RETENTION';
export interface LedgerEntry {
  id: ID; kind: LedgerKind; partyId: ID; vehicleId?: ID; date: ISODate; description: string; debit: Paise; credit: Paise; category?: string; voucherNo?: string;
}
