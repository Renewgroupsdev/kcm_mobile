import { api, EP, writeWithOutbox } from '@/core/api';
import { FollowUpCall, WorkLog } from '@/domain/models';
import { AssignmentDetail, AssignmentView, BillView, CallbackItem, CallListItem, CustomerFollowUp, DueReminder } from '@/domain/models/views';
import { istDate } from '@/core/utils/date';
import { cleanQuery } from '@/data/mappers';
import { BillingRepository, EndWorkInput, LogCallInput, StartWorkInput, WorkRepository } from '../interfaces';

export class ApiWorkRepository implements WorkRepository {
  /** Defaults to today (IST). */
  myAssignments(date: string = istDate()) { return api.get<AssignmentView[]>(EP.myAssignments, cleanQuery({ date })); }
  assignment(id: string) { return api.get<AssignmentDetail>(EP.assignment(id)); }
  startWork(i: StartWorkInput) {
    return writeWithOutbox<WorkLog>('POST', EP.workStart, { id: i.logId, assignmentId: i.assignmentId, photo: i.photo, outsideSite: i.outsideSite });
  }
  endWork(i: EndWorkInput) {
    return writeWithOutbox<WorkLog>('POST', EP.workEnd(i.logId), { photo: i.photo, remark: i.remark, outsideSite: i.outsideSite });
  }
  logs(params: { vehicleId?: string; from?: string; to?: string }) { return api.get<WorkLog[]>(EP.workLogs, cleanQuery(params)); }
}

export class ApiBillingRepository implements BillingRepository {
  callList(date?: string) { return api.get<CallListItem[]>(EP.callList, cleanQuery({ date })); }
  customerFollowUp(customerId: string) { return api.get<CustomerFollowUp>(EP.customerFollowup(customerId)); }
  customerBills(customerId: string) { return api.get<BillView[]>(EP.customerBills(customerId)); }
  logCall(input: LogCallInput) { return api.post<FollowUpCall>(EP.calls, input); }
  callbacks() { return api.get<CallbackItem[]>(EP.callbacks); }
  dueReminders(range?: { from: string; to: string }) { return api.get<DueReminder[]>(EP.reminders, range ? cleanQuery(range) : undefined); }
}
