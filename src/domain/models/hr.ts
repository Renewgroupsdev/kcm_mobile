import { ID, ISODate, Paise, Photo } from './common';

export interface Employee { id: ID; name: string; phone: string; designation: string; monthlySalary: Paise }
export interface ExpenseAdvance { id: ID; employeeId: ID; amount: Paise; date: ISODate; givenBy: ID }
export type ExpenseStatus = 'SUBMITTED' | 'VERIFIED' | 'REJECTED';
export interface Expense {
  id: ID; employeeId: ID; date: ISODate; category: string; amount: Paise; billPhoto?: Photo; remark?: string; vehicleId?: ID; siteId?: ID;
  /** Verification happens on the web portal; the app only shows the result. */
  status: ExpenseStatus; rejectReason?: string; createdAt: ISODate;
}
export interface PayslipLine { label: string; amount: Paise; kind: 'EARNING' | 'DEDUCTION' }
export interface Payslip { id: ID; employeeId: ID; month: string; gross: Paise; advanceDeduction: Paise; increment: Paise; net: Paise; attendanceDays?: number; workingDays?: number; lines: PayslipLine[] }
