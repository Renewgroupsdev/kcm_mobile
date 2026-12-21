import { Expense, Paise, Photo } from '@/domain/models';
import { AdvanceView, ExpenseBalance, PayslipDetail, TeamEmployeeExpenses, TeamExpenseRow, VehicleDocView } from '@/domain/models/views';
import { Payslip } from '@/domain/models';

/** billPhoto may be omitted only for categories the config allows without a bill (e.g. small food). */
export interface ExpenseInput { date: string; category: string; amount: Paise; billPhoto?: Photo; remark?: string; vehicleId?: string; siteId?: string }
/** A write that could not reach the server is queued (outbox) and sent later. */
export type ExpenseWrite = { queued: false; data: Expense } | { queued: true };

export interface HrRepository {
  myExpenses(month?: string): Promise<Expense[]>;
  addExpense(input: ExpenseInput): Promise<ExpenseWrite>;
  updateExpense(id: string, input: ExpenseInput): Promise<Expense>;
  deleteExpense(id: string): Promise<void>;
  expenseBalance(month?: string): Promise<ExpenseBalance>;
  myAdvances(month?: string): Promise<AdvanceView[]>;
  /** Needs finance.amounts.view (403 otherwise). */
  teamExpenses(month?: string): Promise<TeamExpenseRow[]>;
  teamEmployeeExpenses(employeeId: string, month?: string): Promise<TeamEmployeeExpenses>;
  myPayslips(): Promise<Payslip[]>;
  payslip(id: string): Promise<PayslipDetail>;
  myVehicleDocuments(): Promise<VehicleDocView[]>;
}
