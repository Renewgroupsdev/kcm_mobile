import { ID } from './common';

export interface Customer {
  id: ID; name: string; gstin: string; address: string; contactPerson: string; phone: string; creditDays: number;
}
export interface Vendor {
  id: ID; name: string; gstin: string; address: string; contactPerson: string; phone: string;
  accountNo?: string; ifsc?: string;
}
