import { useCallback, useMemo, useState } from 'react';
import { useAppNavigation, SCREEN } from '@/core/navigation';
import { nowISO } from '@/core/utils/date';
import { useCallbacks } from '@/data/queries';
import { CallbackGroup, callbackGroup } from '@/domain/rules';
import { dialCustomer, usePendingCallPrompt } from '../services/pendingCall';

export const CALLBACK_GROUPS: CallbackGroup[] = ['OVERDUE', 'TODAY', 'TOMORROW', 'LATER'];

/** Scheduled call-backs grouped Overdue / Today / Tomorrow / Later. */
export function useCallbacksViewModel() {
  const nav = useAppNavigation();
  const q = useCallbacks();
  const [reschedule, setReschedule] = useState<string | null>(null);
  usePendingCallPrompt();
  const groups = useMemo(() => {
    const now = nowISO();
    return CALLBACK_GROUPS.map(g => ({ group: g, items: (q.data ?? []).filter(c => callbackGroup(c, now) === g) })).filter(g => g.items.length > 0);
  }, [q.data]);
  return {
    groups, loading: q.isLoading, error: q.isError, refreshing: q.isRefetching, refetch: q.refetch, reschedule,
    call: useCallback((c: { customerId: string; phone: string }) => dialCustomer(c.customerId, c.phone), []),
    /** Reschedule and "Mark done" both log a new result for the customer (a newer call clears the call-back). */
    markDone: useCallback((customerId: string) => nav.navigateTo(SCREEN.callLog, { customerId }), [nav]),
    startReschedule: setReschedule,
    open: useCallback((customerId: string) => nav.navigateTo(SCREEN.callListCustomer, { id: customerId }), [nav]),
    goBack: nav.goBack,
  };
}
