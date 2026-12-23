import { api, EP, writeWithOutbox } from '@/core/api';
import { Customer, Expense, ExpenseAdvance, LiftInput, Payslip, VehicleLift } from '@/domain/models';
import {
  AdvanceGiver, AdvanceView, CustomerHistory, ExpenseBalance, TeamEmployeeExpenses, TeamExpenseRow, FinanceSummary, LedgerRow, PayslipDetail, VehicleDocView, VehicleHistory, VehicleListItem, VehiclePnLRow,
} from '@/domain/models/views';
import { CustomerSearchItem, FinanceDashboard, LedgerInfo, LedgerStatement, PnLNamedRow, SiteWorkLogRow, VehiclePnLDetail, VehicleSearchItem } from '@/domain/models/history';
import { cleanQuery } from '@/data/mappers';
import { CustomerTabName, DateRange, ExpenseInput, FinanceRepository, HistoryRepository, HrRepository, TabParams, VehicleFilters, VehicleTabName } from '../interfaces';

export class ApiHistoryRepository implements HistoryRepository {
  searchVehicles(search?: string) { return api.get<VehicleListItem[]>(EP.vehicles, cleanQuery({ search })); }
  vehicleHistory(id: string) { return api.get<VehicleHistory>(EP.vehicleHistory(id)); }
  searchCustomers(search?: string) { return api.get<Customer[]>(EP.customers, cleanQuery({ search })); }
  customerHistory(id: string) { return api.get<CustomerHistory>(EP.customerHistory(id)); }
  vehicles(filters: VehicleFilters) { return api.get<VehicleSearchItem[]>(EP.vehicles, cleanQuery({ ...filters })); }
  addLift(id: string, input: LiftInput) { return api.post<VehicleLift>(EP.vehicleLifts(id), input); }
  vehicleTab<T>(id: string, tab: VehicleTabName, params: TabParams = {}) { return api.get<T>(EP.vehicleHistory(id), cleanQuery({ tab, ...params })); }
  siteLogs(vehicleId: string, siteId: string) { return api.get<SiteWorkLogRow[]>(EP.siteLogs(vehicleId, siteId)); }
  customerTab<T>(id: string, tab: CustomerTabName) { return api.get<T>(EP.customerHistory(id), cleanQuery({ tab })); }
  customers(search?: string) { return api.get<CustomerSearchItem[]>(EP.customers, cleanQuery({ search })); }
}

export class ApiFinanceRepository implements FinanceRepository {
  summary(month?: string) { return api.get<FinanceSummary>(EP.financeSummary, cleanQuery({ month })); }
  vehiclePnL(month?: string) { return api.get<VehiclePnLRow[]>(EP.vehiclePnl, cleanQuery({ month })); }
  ledger(partyId: string) { return api.get<LedgerRow[]>(EP.ledger(partyId)); }
  dashboard(r: DateRange) { return api.get<FinanceDashboard>(EP.financeSummary, cleanQuery({ ...r })); }
  vehiclesPnL(r: DateRange) { return api.get<VehiclePnLRow[]>(EP.vehiclePnl, cleanQuery({ ...r, all: '1' })); }
  sitePnL(r: DateRange) { return api.get<PnLNamedRow[]>(EP.sitePnl, cleanQuery({ ...r })); }
  customerPnL(r: DateRange) { return api.get<PnLNamedRow[]>(EP.customerPnl, cleanQuery({ ...r })); }
  vehiclePnLDetail(id: string, r: DateRange) { return api.get<VehiclePnLDetail>(EP.vehiclePnlDetail(id), cleanQuery({ ...r })); }
  ledgers(type?: string) { return api.get<LedgerInfo[]>(EP.ledgers, cleanQuery({ type })); }
  ledgerStatement(id: string, r: Partial<DateRange> = {}) { return api.get<LedgerStatement>(EP.ledgerEntries(id), cleanQuery({ ...r })); }
}

export class ApiHrRepository implements HrRepository {
  myExpenses(month?: string) { return api.get<Expense[]>(EP.myExpenses, cleanQuery({ month })); }
  addExpense(input: ExpenseInput) { return writeWithOutbox<Expense>('POST', EP.expenses, input); }
  updateExpense(id: string, input: ExpenseInput) { return api.patch<Expense>(EP.expense(id), input); }
  async deleteExpense(id: string) { await api.delete(EP.expense(id)); }
  expenseBalance(month?: string) { return api.get<ExpenseBalance>(EP.expenseBalance, cleanQuery({ month })); }
  receiveMoney(input: { amount: number; givenBy: string; date?: string }) { return api.post<ExpenseAdvance>(EP.myAdvances, input); }
  advanceGivers() { return api.get<AdvanceGiver[]>(EP.advanceGivers); }
  myAdvances(month?: string) { return api.get<AdvanceView[]>(EP.myAdvances, cleanQuery({ month })); }
  teamExpenses(month?: string) { return api.get<TeamExpenseRow[]>(EP.teamExpenses, cleanQuery({ month })); }
  teamEmployeeExpenses(employeeId: string, month?: string) { return api.get<TeamEmployeeExpenses>(EP.teamEmployeeExpenses(employeeId), cleanQuery({ month })); }
  myPayslips() { return api.get<Payslip[]>(EP.myPayslips); }
  payslip(id: string) { return api.get<PayslipDetail>(EP.payslip(id)); }
  myVehicleDocuments() { return api.get<VehicleDocView[]>(EP.myVehicleDocs); }
}
