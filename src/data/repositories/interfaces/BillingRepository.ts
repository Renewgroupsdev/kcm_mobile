import { CallResult, FollowUpCall, Paise } from '@/domain/models';
import { BillView, CallbackItem, CallListItem, CustomerFollowUp, DueReminder } from '@/domain/models/views';

export interface LogCallInput {
  customerId: string; billId?: string; result: CallResult; remark: string; promisedDate?: string; promisedAmount?: Paise; callbackAt?: string;
}

export interface BillingRepository {
  /** Customers with a pending balance on an overdue bill (daily follow-up list). */
  callList(date?: string): Promise<CallListItem[]>;
  /** Balance split, bills, calls and per-site totals of one customer. */
  customerFollowUp(customerId: string): Promise<CustomerFollowUp>;
  customerBills(customerId: string): Promise<BillView[]>;
  logCall(input: LogCallInput): Promise<FollowUpCall>;
  callbacks(): Promise<CallbackItem[]>;
  /** EMI, document renewals, vehicle tax window, e-way expiry. */
  /** No range: the "due soon" feed. With from/to (ISO): every item due in that range (calendar). */
  dueReminders(range?: { from: string; to: string }): Promise<DueReminder[]>;
}
