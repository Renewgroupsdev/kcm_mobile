import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Expense, LiftInput } from '@/domain/models';
import { ExpenseBalance } from '@/domain/models/views';
import { CustomerTabName, DateRange, ExpenseInput, repositories as r, TabParams, VehicleFilters, VehicleTabName } from '@/data/repositories';
import { qk } from './queryKeys';
import { useApiMutation } from './useApiMutation';

export const useVehicles = (search?: string) => useQuery({ queryKey: qk.vehicles(search), queryFn: () => r.history.searchVehicles(search) });
export const useVehicleHistory = (id: string) => useQuery({ queryKey: qk.vehicleHistory(id), queryFn: () => r.history.vehicleHistory(id), enabled: !!id });
export const useCustomers = (search?: string) => useQuery({ queryKey: qk.customers(search), queryFn: () => r.history.searchCustomers(search) });
export const useCustomerHistory = (id: string) => useQuery({ queryKey: qk.customerHistory(id), queryFn: () => r.history.customerHistory(id), enabled: !!id });

export const useFinanceSummary = (month?: string) => useQuery({ queryKey: qk.financeSummary(month), queryFn: () => r.finance.summary(month) });
export const useVehiclePnl = (month?: string) => useQuery({ queryKey: qk.vehiclePnl(month), queryFn: () => r.finance.vehiclePnL(month) });
export const useLedger = (partyId: string) => useQuery({ queryKey: qk.ledger(partyId), queryFn: () => r.finance.ledger(partyId), enabled: !!partyId });

const FIVE_MIN = 5 * 60_000;
export const useVehicleSearch = (f: VehicleFilters) => useQuery({ queryKey: qk.vehicleSearch(f), queryFn: () => r.history.vehicles(f), staleTime: FIVE_MIN });
/** Each history tab is its own query, fetched only when opened (enabled) and cached 5 minutes. */
export const useVehicleTab = <T,>(id: string, tab: VehicleTabName, params: TabParams = {}, enabled = true) =>
  useQuery({ queryKey: qk.vehicleTab(id, tab, params), queryFn: () => r.history.vehicleTab<T>(id, tab, params), enabled: enabled && !!id, staleTime: FIVE_MIN });
export const useSiteLogs = (vehicleId: string, siteId: string) => useQuery({ queryKey: qk.siteLogs(vehicleId, siteId), queryFn: () => r.history.siteLogs(vehicleId, siteId), enabled: !!siteId, staleTime: FIVE_MIN });
export const useCustomerSearch = (search?: string) => useQuery({ queryKey: qk.customerSearch(search), queryFn: () => r.history.customers(search), staleTime: FIVE_MIN });
export const useCustomerTab = <T,>(id: string, tab: CustomerTabName, enabled = true) =>
  useQuery({ queryKey: qk.customerTab(id, tab), queryFn: () => r.history.customerTab<T>(id, tab), enabled: enabled && !!id, staleTime: FIVE_MIN });

export const useFinanceDashboard = (range: DateRange) => useQuery({ queryKey: qk.fin('dash', range), queryFn: () => r.finance.dashboard(range), staleTime: FIVE_MIN });
export const useVehiclesPnL = (range: DateRange) => useQuery({ queryKey: qk.fin('vehicles', range), queryFn: () => r.finance.vehiclesPnL(range), staleTime: FIVE_MIN });
export const useSitePnL = (range: DateRange) => useQuery({ queryKey: qk.fin('sites', range), queryFn: () => r.finance.sitePnL(range), staleTime: FIVE_MIN });
export const useCustomerPnL = (range: DateRange) => useQuery({ queryKey: qk.fin('customers', range), queryFn: () => r.finance.customerPnL(range), staleTime: FIVE_MIN });
export const useVehiclePnLDetail = (id: string, range: DateRange, enabled = true) => useQuery({ queryKey: qk.fin('vehicle', range, id), queryFn: () => r.finance.vehiclePnLDetail(id, range), enabled: enabled && !!id, staleTime: FIVE_MIN });
export const useLedgers = (type?: string) => useQuery({ queryKey: qk.ledgers(type), queryFn: () => r.finance.ledgers(type), staleTime: FIVE_MIN });
export const useLedgerStatement = (id: string, range: Partial<DateRange> = {}) => useQuery({ queryKey: qk.ledgerStatement(id, range), queryFn: () => r.finance.ledgerStatement(id, range), enabled: !!id, staleTime: FIVE_MIN });

export const useMyExpenses = (month?: string) => useQuery({ queryKey: qk.expenseMonth(month), queryFn: () => r.hr.myExpenses(month) });
export const useExpenseBalance = (month?: string) => useQuery({ queryKey: qk.expenseBalanceMonth(month), queryFn: () => r.hr.expenseBalance(month) });
export const useMyAdvances = (month?: string) => useQuery({ queryKey: qk.advances(month), queryFn: () => r.hr.myAdvances(month) });
export const useAddLift = () => useApiMutation((v: { id: string; input: LiftInput }) => r.history.addLift(v.id, v.input), [['vehicleTab']]);
export const useAdvanceGivers = (enabled = true) => useQuery({ queryKey: ['advanceGivers'], queryFn: () => r.hr.advanceGivers(), enabled });
export const useReceiveMoney = () => useApiMutation((i: { amount: number; givenBy: string; date?: string }) => r.hr.receiveMoney(i), [['expenseBalance'], ['advances']]);
export const useTeamExpenses = (month?: string) => useQuery({ queryKey: qk.teamExpenses(month), queryFn: () => r.hr.teamExpenses(month) });
export const useTeamEmployeeExpenses = (id: string, month?: string) => useQuery({ queryKey: qk.teamEmployee(id, month), queryFn: () => r.hr.teamEmployeeExpenses(id, month), enabled: !!id });

/**
 * Adds an expense. The list and balance caches are updated at once (optimistic); the entry is rolled back if the
 * server rejects it. Offline writes stay in the outbox, so the optimistic row is kept (shown as pending).
 */
export function useAddExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: ExpenseInput) => r.hr.addExpense(v),
    onMutate: async (v: ExpenseInput) => {
      await qc.cancelQueries({ queryKey: qk.expenses });
      await qc.cancelQueries({ queryKey: qk.expenseBalance });
      const prevLists = qc.getQueriesData<Expense[]>({ queryKey: qk.expenses });
      const prevBal = qc.getQueriesData<ExpenseBalance>({ queryKey: qk.expenseBalance });
      const tmp: Expense = { id: `tmp-${Date.now()}`, employeeId: '', date: v.date, category: v.category, amount: v.amount, billPhoto: v.billPhoto, remark: v.remark, vehicleId: v.vehicleId, siteId: v.siteId, status: 'SUBMITTED', createdAt: v.date };
      qc.setQueriesData<Expense[]>({ queryKey: qk.expenses }, old => (old ? [tmp, ...old] : old));
      qc.setQueriesData<ExpenseBalance>({ queryKey: qk.expenseBalance }, old => (old ? {
        ...old, spent: old.spent + v.amount, balance: old.balance - v.amount, monthSpent: old.monthSpent + v.amount, overLimit: old.monthSpent + v.amount > old.monthlyLimit,
      } : old));
      return { prevLists, prevBal };
    },
    onError: (_e, _v, ctx) => {
      ctx?.prevLists.forEach(([k, d]) => qc.setQueryData(k, d));
      ctx?.prevBal.forEach(([k, d]) => qc.setQueryData(k, d));
    },
    onSettled: (data) => (data && 'queued' in data && data.queued ? undefined : Promise.all([qc.invalidateQueries({ queryKey: qk.expenses }), qc.invalidateQueries({ queryKey: qk.expenseBalance })])),
  });
}
export const useUpdateExpense = () => useApiMutation((v: { id: string; input: ExpenseInput }) => r.hr.updateExpense(v.id, v.input), [qk.expenses, qk.expenseBalance]);
export const useDeleteExpense = () => useApiMutation((id: string) => r.hr.deleteExpense(id), [qk.expenses, qk.expenseBalance]);
export const usePayslips = () => useQuery({ queryKey: qk.payslips, queryFn: () => r.hr.myPayslips() });
export const usePayslip = (id: string) => useQuery({ queryKey: qk.payslip(id), queryFn: () => r.hr.payslip(id), enabled: !!id });
export const useMyVehicleDocs = () => useQuery({ queryKey: qk.vehicleDocs, queryFn: () => r.hr.myVehicleDocuments() });
