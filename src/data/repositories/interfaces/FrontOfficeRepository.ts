import { AssignedJob, AssignmentInput, AssignOptions, AttendanceStatus, Employee, Expense, Role, StaffAttendanceDay, StaffAttendanceMonth, StaffLeave, WorkSummary } from '@/domain/models';
import { ExpenseInput } from './HrRepository';

export interface StaffRosterFilters { date?: string; role?: string; search?: string }
export interface MarkInput { employeeId: string; status: AttendanceStatus; remark?: string }
export interface NewEmployeeInput { name: string; phone: string; role: Role; designation?: string }
export interface ProxyExpenseInput extends ExpenseInput { employeeId: string }
/** An expense the front office entered, with the staff member's name. */
export type ProxyExpense = Expense & { employeeName: string };

/** Front Office: attendance for operators / drivers / employees, and expenses entered on their behalf. */
export interface FrontOfficeRepository {
  /** Today's list (people on long leave are NOT in `rows`, they are in `onLeave`) + summary. Needs attendance.view. */
  staff(filters?: StaffRosterFilters): Promise<StaffAttendanceDay>;
  /** Saves many Present / Absent choices for today at once; a person marked before is overwritten. */
  saveMarks(marks: MarkInput[]): Promise<{ updated: number }>;
  /** Long leave from today: hides the person from the list. */
  startLeave(input: { employeeId: string; reason?: string }): Promise<StaffLeave>;
  /** Ends the long leave: the person is back in the list from today. */
  rejoin(employeeId: string): Promise<StaffLeave>;
  staffMonth(employeeId: string, month?: string): Promise<StaffAttendanceMonth>;
  /** Expenses this user entered: one month (by expense date), else one day (default today). */
  expenses(filter?: { date?: string; month?: string; employeeId?: string }): Promise<ProxyExpense[]>;
  addExpense(input: ProxyExpenseInput): Promise<Expense>;
  /** Adds a new staff member (operator / driver / employee). They show up in attendance, expenses and the employee list at once. Needs employee.add. */
  addEmployee(input: NewEmployeeInput): Promise<Employee>;
  /** Crane tons today / this week, fleet status and busiest cranes for the home card. Needs vehicle.work.view. */
  workSummary(): Promise<WorkSummary>;
  /** Customers, sites, vehicles and people to pick from when planning a job on a date. Needs work.assign. */
  assignOptions(date?: string, excludeId?: string): Promise<AssignOptions>;
  /** Jobs planned for a date. */
  assignedJobs(date?: string): Promise<AssignedJob[]>;
  /** Plans a job: vehicle + site (customer comes from the site) + operator / driver + time. */
  assignWork(input: AssignmentInput): Promise<AssignedJob>;
  /** Changes a job that has not started. */
  updateAssignment(id: string, input: AssignmentInput): Promise<AssignedJob>;
  /** Takes back a job that has not started. */
  cancelAssignment(id: string): Promise<{ ok: true }>;
}
