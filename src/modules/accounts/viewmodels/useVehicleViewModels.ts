import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { navigateTo, SCREEN, useAppNavigation } from '@/core/navigation';
import { usePermission } from '@/core/permissions';
import { P } from '@/core/permissions/permissions';
import { callNumber } from '@/core/services/phone';
import { printToPdf } from '@/core/services/files';
import { shareFile } from '@/core/services/share';
import { toast } from '@/core/ui/toastStore';
import { formatDate } from '@/core/utils/date';
import { formatINR } from '@/core/utils/money';
import { useSiteLogs, useVehicleSearch, useVehicleTab, useVehiclePnLDetail } from '@/data/queries';
import {
  SiteWorkLogRow, VehicleExpensesTab, VehicleOverviewTab, VehiclePnLDetail, VehicleServiceTab, VehicleSiteRow, VehicleSitesTab, VehicleTrackingTab,
} from '@/domain/models/history';
import { esc, htmlTable, monthShift, Period, periodRange, PERIODS } from '../services/periods';
import { DateRange } from '../services/periods';

export const VEHICLE_TYPES = ['CRANE', 'TRUCK', 'POCLAIN', 'JCB', 'OTHER'] as const;
export const VEHICLE_STATUSES = ['WORKING', 'IDLE', 'REPAIR', 'SOLD'] as const;

/** Vehicle search: registration no., chassis no. or name + type / status / site / customer filters. */
export function useVehicleSearchViewModel() {
  const [search, setSearch] = useState('');
  const [type, setType] = useState<string | undefined>();
  const [status, setStatus] = useState<string | undefined>();
  const [siteId, setSiteId] = useState<string | undefined>();
  const [customerId, setCustomerId] = useState<string | undefined>();
  const [sheet, setSheet] = useState(false);
  // Status is filtered here (not on the server) so the status tiles can show their counts for the other filters.
  const q = useVehicleSearch({ search: search.trim() || undefined, type, siteId, customerId });
  // Site / customer choices come from the vehicles that are currently assigned.
  const base = useVehicleSearch({});
  const sites = useMemo(() => Array.from(new Map((base.data ?? []).filter(v => v.currentAssignment).map(v => [v.currentAssignment?.siteId as string, v.siteName ?? ''])).entries()).map(([id, name]) => ({ id, name })), [base.data]);
  const customers = useMemo(() => Array.from(new Map((base.data ?? []).filter(v => v.currentAssignment).map(v => [v.currentAssignment?.customerId as string, v.customerName ?? ''])).entries()).map(([id, name]) => ({ id, name })), [base.data]);
  const all = useMemo(() => q.data ?? [], [q.data]);
  const items = useMemo(() => (status ? all.filter(v => v.status === status) : all), [all, status]);
  const counts = useMemo(() => VEHICLE_STATUSES.map(k => ({ key: k as string | undefined, count: all.filter(v => v.status === k).length })), [all]);
  const activeFilters = [type, siteId, customerId].filter(Boolean).length;
  return {
    sheet, openSheet: () => setSheet(true), closeSheet: () => setSheet(false), counts, total: all.length, activeFilters,
    clearFilters: () => { setType(undefined); setSiteId(undefined); setCustomerId(undefined); },
    items, search, setSearch, type, setType, status, setStatus, siteId, setSiteId, customerId, setCustomerId, sites, customers,
    loading: q.isLoading, error: q.isError, refreshing: q.isRefetching, refetch: q.refetch,
    open: useCallback((id: string) => navigateTo(SCREEN.vehicleHistory, { id }), []),
  };
}

export type VehicleTab = 'overview' | 'sites' | 'lifts' | 'service' | 'expenses' | 'tracking' | 'finance';

/** Vehicle history shell: header, tab switch (Finance only with finance.pnl.view), share as PDF. */
export function useVehicleHistoryViewModel(id: string, initialTab: VehicleTab = 'overview') {
  const { t } = useTranslation();
  const nav = useAppNavigation();
  const canFinance = usePermission(P.FINANCE_VIEW);
  const canFull = usePermission(P.VEHICLE_HISTORY);
  const [tab, setTab] = useState<VehicleTab>(initialTab);
  const head = useVehicleSearch({});
  const vehicle = head.data?.find(v => v.id === id);
  const [period, setPeriod] = useState<Period>('THIS_MONTH');
  const overview = useVehicleTab<VehicleOverviewTab>(id, 'overview', periodRange(period));
  const tabs = useMemo<VehicleTab[]>(() => (!canFull ? ['overview', 'sites', 'lifts'] : canFinance ? ['overview', 'sites', 'lifts', 'service', 'expenses', 'tracking', 'finance'] : ['overview', 'sites', 'lifts', 'service', 'expenses', 'tracking']), [canFinance, canFull]);

  const sharePdf = useCallback(async () => {
    const o = overview.data;
    if (!vehicle || !o) {
      return;
    }
    try {
      const rows: string[][] = [
        [t('vehicle.daysWorked'), String(o.kpis.daysWorked)], [t('vehicle.actualHours'), String(o.kpis.actualHours)], [t('vehicle.overtimeHours'), String(o.kpis.overtimeHours)], [t('vehicle.daysNoWork'), String(o.kpis.daysNoWork)],
        ...(o.kpis.income !== undefined ? [[t('vehicle.income'), formatINR(o.kpis.income)], [t('vehicle.expense'), formatINR(o.kpis.expense ?? 0)], [t('vehicle.profit'), formatINR(o.kpis.profit ?? 0)]] : []),
      ];
      const path = await printToPdf(htmlTable(`${vehicle.name} ${vehicle.regNo ?? ''} (${formatDate(o.from)} – ${formatDate(o.to)})`, [t('vehicle.kpi'), t('vehicle.value')], rows), `vehicle-${vehicle.name}`);
      await shareFile(path, 'application/pdf', vehicle.name);
    } catch {
      toast.error(t('error.unknown'));
    }
  }, [vehicle, overview.data, t]);

  return {
    vehicle, tab, setTab, tabs, period, setPeriod, loading: head.isLoading, error: head.isError, retry: head.refetch, overview: overview.data,
    callOperator: useCallback(() => (overview.data?.present.operatorPhone ? callNumber(overview.data.present.operatorPhone) : Promise.resolve()), [overview.data]),
    sharePdf, goBack: nav.goBack,
  };
}

/** Sites tab: paginated site rows (20) with period, customer and site filters; tap -> day-wise logs. */
export function useVehicleSitesViewModel(id: string) {
  const [period, setPeriod] = useState<Period>('ALL');
  const [customerId, setCustomerId] = useState<string | undefined>();
  const [siteId, setSiteId] = useState<string | undefined>();
  const [pages, setPages] = useState(1);
  const [picked, setPicked] = useState<VehicleSiteRow | null>(null);
  const [filterSheet, setFilterSheet] = useState(false);
  const range = periodRange(period);
  const q = useVehicleTab<VehicleSitesTab>(id, 'sites', { ...(period === 'ALL' ? {} : range), customerId, siteId, page: pages });
  const logs = useSiteLogs(id, picked?.siteId ?? '');
  const [viewer, setViewer] = useState<string | undefined>();
  return {
    period, periods: PERIODS, setPeriod: (p: Period) => { setPeriod(p); setPages(1); }, customerId, setCustomerId: (c?: string) => { setCustomerId(c); setPages(1); }, siteId, setSiteId: (s?: string) => { setSiteId(s); setPages(1); },
    data: q.data, loading: q.isLoading, error: q.isError, refetch: q.refetch, hasMore: !!q.data && q.data.page * q.data.pageSize < q.data.total, more: () => setPages(p => p + 1),
    filterSheet, setFilterSheet, picked, pick: setPicked, closePick: () => setPicked(null), logs: (logs.data ?? []) as SiteWorkLogRow[], logsLoading: logs.isLoading, viewer, openViewer: setViewer, closeViewer: () => setViewer(undefined),
  };
}

export const useVehicleServiceViewModel = (id: string) => { const q = useVehicleTab<VehicleServiceTab>(id, 'service'); return { data: q.data, loading: q.isLoading, error: q.isError, refetch: q.refetch }; };
export const useVehicleExpensesViewModel = (id: string) => { const q = useVehicleTab<VehicleExpensesTab>(id, 'expenses'); return { data: q.data, loading: q.isLoading, error: q.isError, refetch: q.refetch }; };
export function useVehicleTrackingViewModel(id: string) {
  const q = useVehicleTab<VehicleTrackingTab>(id, 'tracking');
  return { data: q.data, loading: q.isLoading, error: q.isError, refetch: q.refetch, openLive: useCallback(() => navigateTo('tracking.vehicle.live', { id }), [id]) };
}

/** Finance tab: monthly P&L (income / expense rows via the vehiclePnL rule) with a month switch and a 6-month chart. */
export function useVehicleFinanceViewModel(id: string) {
  const [range, setRange] = useState<DateRange>(() => periodRange('LAST_MONTH'));
  const q = useVehiclePnLDetail(id, range);
  const d = q.data as VehiclePnLDetail | undefined;
  return { range, month: range.from.slice(0, 7), prev: () => setRange(r => monthShift(r, -1)), next: () => setRange(r => monthShift(r, 1)), data: d, loading: q.isLoading, error: q.isError, refetch: q.refetch };
}
export { esc };
