import { api, EP } from '@/core/api';
import { AssignedJob, AssignmentInput, AssignOptions, Employee, Expense, StaffAttendanceDay, StaffAttendanceMonth, StaffLeave, WorkSummary } from '@/domain/models';
import { cleanQuery } from '@/data/mappers';
import { FrontOfficeRepository, MarkInput, NewEmployeeInput, ProxyExpense, ProxyExpenseInput, StaffRosterFilters } from '../interfaces';

export class ApiFrontOfficeRepository implements FrontOfficeRepository {
  staff(filters: StaffRosterFilters = {}) { return api.get<StaffAttendanceDay>(EP.staffRoster, cleanQuery({ ...filters })); }
  saveMarks(marks: MarkInput[]) { return api.post<{ updated: number }>(EP.attendanceBulk, { marks }); }
  startLeave(input: { employeeId: string; reason?: string }) { return api.post<StaffLeave>(EP.leaveStart, input); }
  rejoin(employeeId: string) { return api.post<StaffLeave>(EP.leaveRejoin, { employeeId }); }
  staffMonth(employeeId: string, month?: string) { return api.get<StaffAttendanceMonth>(EP.staffMonthAttendance(employeeId), cleanQuery({ month })); }
  expenses(filter: { date?: string; month?: string; employeeId?: string } = {}) { return api.get<ProxyExpense[]>(EP.proxyExpenses, cleanQuery({ ...filter })); }
  addExpense(input: ProxyExpenseInput) { return api.post<Expense>(EP.proxyExpenses, input); }
  addEmployee(input: NewEmployeeInput) { return api.post<Employee>(EP.staffEmployees, input); }
  workSummary() { return api.get<WorkSummary>(EP.workSummary); }
  assignOptions(date?: string, excludeId?: string) { return api.get<AssignOptions>(EP.assignOptions, cleanQuery({ date, exclude: excludeId })); }
  assignedJobs(date?: string) { return api.get<AssignedJob[]>(EP.assignedJobs, cleanQuery({ date })); }
  assignWork(input: AssignmentInput) { return api.post<AssignedJob>(EP.assignedJobs, input); }
  updateAssignment(id: string, input: AssignmentInput) { return api.put<AssignedJob>(EP.assignedJob(id), input); }
  cancelAssignment(id: string) { return api.delete<{ ok: true }>(EP.assignedJob(id)); }
}
