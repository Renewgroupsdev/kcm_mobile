import { useQuery } from '@tanstack/react-query';
import { AssignmentInput } from '@/domain/models';
import { repositories as r, MarkInput, NewEmployeeInput, ProxyExpenseInput, StaffRosterFilters } from '@/data/repositories';
import { qk } from './queryKeys';
import { useApiMutation } from './useApiMutation';

/** Today's list. */
export const useStaffRoster = (f: StaffRosterFilters = {}, enabled = true) =>
  useQuery({ queryKey: [...qk.staffRoster(f.date), f.role ?? '', f.search ?? ''], queryFn: () => r.frontOffice.staff(f), enabled });
export const useStaffMonth = (employeeId: string, month?: string) =>
  useQuery({ queryKey: qk.staffMonth(employeeId, month), queryFn: () => r.frontOffice.staffMonth(employeeId, month), enabled: !!employeeId });
export const useProxyExpenses = (filter: { date?: string; month?: string; employeeId?: string } = {}, enabled = true) =>
  useQuery({ queryKey: qk.proxyExpenses(filter.month ?? filter.date, filter.employeeId), queryFn: () => r.frontOffice.expenses(filter), enabled });

const ATT_KEYS = [['staffRoster'], ['staffMonth'], ['badges']];
export const useSaveAttendance = () => useApiMutation((marks: MarkInput[]) => r.frontOffice.saveMarks(marks), ATT_KEYS);
export const useStartLeave = () => useApiMutation((i: { employeeId: string; reason?: string }) => r.frontOffice.startLeave(i), ATT_KEYS);
export const useRejoin = () => useApiMutation((employeeId: string) => r.frontOffice.rejoin(employeeId), ATT_KEYS);
export const useAddEmployee = () => useApiMutation((i: NewEmployeeInput) => r.frontOffice.addEmployee(i), ATT_KEYS);
export const useAddProxyExpense = () => useApiMutation((i: ProxyExpenseInput) => r.frontOffice.addExpense(i), [['proxyExpenses'], ['expenses'], ['teamExpenses']]);

/** Things to pick from when planning a job on a date. */
export const useAssignOptions = (date: string, excludeId?: string) => useQuery({ queryKey: qk.assignOptions(date, excludeId), queryFn: () => r.frontOffice.assignOptions(date, excludeId) });
export const useAssignedJobs = (date: string) => useQuery({ queryKey: qk.assignedJobs(date), queryFn: () => r.frontOffice.assignedJobs(date) });
const JOB_KEYS = [['assignOptions'], ['assignedJobs'], ['assignments'], ['vehicleTab'], ['vehicles']];
export const useAssignWork = () => useApiMutation((i: AssignmentInput) => r.frontOffice.assignWork(i), JOB_KEYS);
export const useUpdateAssignment = () => useApiMutation((v: { id: string; input: AssignmentInput }) => r.frontOffice.updateAssignment(v.id, v.input), JOB_KEYS);
export const useCancelAssignment = () => useApiMutation((id: string) => r.frontOffice.cancelAssignment(id), JOB_KEYS);
