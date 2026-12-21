import { useCallback, useMemo, useState } from 'react';
import { useAppNavigation, SCREEN } from '@/core/navigation';
import { openWhatsApp } from '@/core/services/phone';
import { nowISO } from '@/core/utils/date';
import { useCallList } from '@/data/queries';
import { CallFilter, CallSort, matchesCallFilter, sortCallList, summarizeCallList } from '@/domain/rules';
import { dialCustomer, usePendingCallPrompt } from '../services/pendingCall';

/** Daily payment follow-up list: filter, sort, search, call, open customer. */
export function useCallListViewModel() {
  const nav = useAppNavigation();
  const q = useCallList();
  const [filter, setFilter] = useState<CallFilter>('ALL');
  const [sort, setSort] = useState<CallSort>('OVERDUE');
  const [search, setSearch] = useState('');
  usePendingCallPrompt();

  const all = useMemo(() => q.data ?? [], [q.data]);
  const summary = useMemo(() => summarizeCallList(all), [all]);
  const items = useMemo(() => {
    const now = nowISO();
    const s = search.trim().toLowerCase();
    const f = all.filter(i => matchesCallFilter(i, filter, now) && (!s || i.customerName.toLowerCase().includes(s) || i.phone.includes(s)));
    return sortCallList(f, sort);
  }, [all, filter, sort, search]);

  return {
    items, summary, filter, sort, search, setFilter, setSort, setSearch,
    loading: q.isLoading, error: q.isError, refreshing: q.isRefetching, refresh: q.refetch,
    call: useCallback((i: { customerId: string; phone: string }) => dialCustomer(i.customerId, i.phone), []),
    whatsapp: useCallback((phone: string) => openWhatsApp(phone), []),
    openCustomer: useCallback((customerId: string) => nav.navigateTo(SCREEN.callListCustomer, { id: customerId }), [nav]),
    openCallbacks: useCallback(() => nav.navigateTo(SCREEN.callbacks), [nav]),
  };
}
