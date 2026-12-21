import { useQuery } from '@tanstack/react-query';
import { LogCallInput } from '@/data/repositories';
import { repositories as r } from '@/data/repositories';
import { qk } from './queryKeys';
import { useApiMutation } from './useApiMutation';

export const useCallList = (date?: string) => useQuery({ queryKey: qk.callList(date), queryFn: () => r.billing.callList(date) });
export const useCustomerBills = (id: string) => useQuery({ queryKey: qk.customerBills(id), queryFn: () => r.billing.customerBills(id), enabled: !!id });
export const useCallbacks = () => useQuery({ queryKey: qk.callbacks, queryFn: () => r.billing.callbacks() });
export const useDueReminders = (range?: { from: string; to: string }) => useQuery({ queryKey: qk.reminders(range), queryFn: () => r.billing.dueReminders(range) });
export const useCustomerFollowUp = (id: string) => useQuery({ queryKey: qk.customerFollowUp(id), queryFn: () => r.billing.customerFollowUp(id), enabled: !!id });
export const useLogCall = () => useApiMutation((v: LogCallInput) => r.billing.logCall(v), [['callList'], ['callbacks'], ['customerFollowUp'], ['customerHistory'], ['reminders']]);
