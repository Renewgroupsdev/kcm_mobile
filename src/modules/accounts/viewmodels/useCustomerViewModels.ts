import { useCallback, useState } from 'react';
import { navigateTo, SCREEN, useAppNavigation } from '@/core/navigation';
import { usePermission } from '@/core/permissions';
import { P } from '@/core/permissions/permissions';
import { openWhatsApp, callNumber } from '@/core/services/phone';
import { useCustomerSearch, useCustomerTab } from '@/data/queries';
import { CustomerBillsTab, CustomerCallsTab, CustomerDocKind, CustomerSitesTab, CustomerSummaryTab, CustomerVehiclesTab } from '@/domain/models/history';

/** Customer search by name, GSTIN, phone or project site. */
export function useCustomerSearchViewModel() {
  const [search, setSearch] = useState('');
  const q = useCustomerSearch(search.trim() || undefined);
  return {
    items: q.data ?? [], search, setSearch, loading: q.isLoading, error: q.isError, refreshing: q.isRefetching, refetch: q.refetch,
    open: useCallback((id: string) => navigateTo(SCREEN.customerHistory, { id }), []),
  };
}

export type CustomerTab = 'sites' | 'vehicles' | 'bills' | 'calls';

export function useCustomerHistoryViewModel(id: string) {
  const nav = useAppNavigation();
  const [tab, setTab] = useState<CustomerTab>('sites');
  const s = useCustomerTab<CustomerSummaryTab>(id, 'summary');
  const canLog = usePermission(P.CALL_LOG);
  const phone = s.data?.customer.phone;
  return {
    summary: s.data, tab, setTab, loading: s.isLoading, error: s.isError, retry: s.refetch, canLog,
    call: useCallback(() => (phone ? callNumber(phone) : Promise.resolve()), [phone]), whatsapp: useCallback(() => (phone ? openWhatsApp(phone) : Promise.resolve()), [phone]),
    logCall: useCallback(() => navigateTo(SCREEN.callLog, { customerId: id }), [id]), goBack: nav.goBack,
  };
}

/** Sites tab: Running | Completed, expandable Customer -> Site -> Vehicle tree. */
export function useCustomerSitesViewModel(id: string) {
  const q = useCustomerTab<CustomerSitesTab>(id, 'sites');
  const [completed, setCompleted] = useState(false);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  return { data: q.data, completed, setCompleted, open, toggle: (k: string) => setOpen(o => ({ ...o, [k]: !o[k] })), nodes: completed ? q.data?.completed ?? [] : q.data?.running ?? [], loading: q.isLoading, error: q.isError, refetch: q.refetch };
}
export const useCustomerVehiclesViewModel = (id: string) => { const q = useCustomerTab<CustomerVehiclesTab>(id, 'vehicles'); return { rows: q.data?.rows ?? [], loading: q.isLoading, error: q.isError, refetch: q.refetch }; };
export function useCustomerBillsViewModel(id: string) {
  const q = useCustomerTab<CustomerBillsTab>(id, 'bills');
  const [kind, setKind] = useState<CustomerDocKind>('BILL');
  return { kind, setKind, rows: (q.data?.rows ?? []).filter(r => r.kind === kind), perSite: q.data?.perSite ?? [], loading: q.isLoading, error: q.isError, refetch: q.refetch };
}
export const useCustomerCallsViewModel = (id: string) => { const q = useCustomerTab<CustomerCallsTab>(id, 'calls'); return { calls: q.data?.calls ?? [], loading: q.isLoading, error: q.isError, refetch: q.refetch }; };
