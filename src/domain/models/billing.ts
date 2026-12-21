import { ID, ISODate, Paise } from './common';

export type BillStatus = 'OPEN' | 'PAID';
export interface Bill {
  id: ID; number: string; date: ISODate; customerId: ID; siteId: ID; workOrderId?: ID;
  taxable: Paise; gst: Paise; total: Paise; retention: Paise; tds: Paise; received: Paise;
  dueDate: ISODate; status: BillStatus;
}
export interface Receipt { id: ID; billId: ID; customerId: ID; date: ISODate; amount: Paise; tds: Paise; mode: string }
export type CallResult = 'PROMISED' | 'NO_ANSWER' | 'DISPUTE' | 'PAID' | 'CALL_LATER';
export interface FollowUpCall {
  id: ID; billId?: ID; customerId: ID; calledAt: ISODate; result: CallResult; remark: string;
  promisedDate?: ISODate; promisedAmount?: Paise; callbackAt?: ISODate; byUserId: ID;
}
