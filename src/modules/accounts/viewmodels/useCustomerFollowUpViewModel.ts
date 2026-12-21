import { useCallback, useState } from 'react';
import { useAppNavigation, SCREEN } from '@/core/navigation';
import { openWhatsApp } from '@/core/services/phone';
import { useCustomerFollowUp } from '@/data/queries';
import { dialCustomer, usePendingCallPrompt } from '../services/pendingCall';

export type CustomerTab = 'bills' | 'calls' | 'sites';

/** Customer follow-up detail: balance split, bills, call history, sites. */
export function useCustomerFollowUpViewModel(id: string) {
  const nav = useAppNavigation();
  const q = useCustomerFollowUp(id);
  const [tab, setTab] = useState<CustomerTab>('bills');
  usePendingCallPrompt();
  const c = q.data?.customer;
  return {
    data: q.data, tab, setTab, loading: q.isLoading, error: q.isError, refetch: q.refetch, refreshing: q.isRefetching,
    call: useCallback(() => (c ? dialCustomer(c.id, c.phone) : Promise.resolve()), [c]),
    whatsapp: useCallback(() => (c ? openWhatsApp(c.phone) : Promise.resolve()), [c]),
    logCall: useCallback(() => nav.navigateTo(SCREEN.callLog, { customerId: id }), [nav, id]),
    goBack: nav.goBack,
  };
}
