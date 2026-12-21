import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { ApiError } from '@/core/api';
import { navigateTo, SCREEN, useAppNavigation } from '@/core/navigation';
import { usePermission } from '@/core/permissions';
import { P } from '@/core/permissions/permissions';
import { hapticSuccess, scanBarcode } from '@/core/services/camera';
import { useSessionStore } from '@/core/session';
import { getItem, setItem } from '@/core/storage/storage';
import { toast } from '@/core/ui/toastStore';
import { qk, useAppConfigQuery, useItemLookup, useItems, useMasterRaw } from '@/data/queries';
import { repositories } from '@/data/repositories';
import { ItemView } from '@/domain/models/views';
import { stockBadge } from '@/domain/rules';

const RECENT_KEY = 'kcm.inventory.recentScans';
export interface RecentScan { code: string; name: string; at: string }

/** Stores the user may work in (scope.storeIds), as select options. */
export function useMyStores() {
  const all = useMasterRaw('stores');
  const scope = useSessionStore(s => s.user?.scope.storeIds);
  const options = useMemo(() => (all.data ?? []).filter(o => scope === '*' || !scope || scope.includes(o.value)).map(o => ({ value: o.value, label: o.label ?? o.value })), [all.data, scope]);
  return { options, loading: all.isLoading };
}

/** inventory.scan - SCAN FIRST: camera or manual code -> item detail; unknown code -> "ask office to add it". */
export function useScanViewModel() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [recent, setRecent] = useState<RecentScan[]>([]);
  const [manual, setManual] = useState('');
  const [notFound, setNotFound] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { getItem<RecentScan[]>(RECENT_KEY).then(r => setRecent(r ?? [])); }, []);

  const open = useCallback(async (raw: string) => {
    const code = raw.trim();
    if (!code) {
      return;
    }
    setBusy(true);
    setNotFound(null);
    try {
      const r = await qc.fetchQuery({ queryKey: qk.itemLookup(code), queryFn: () => repositories.inventory.byBarcode(code), staleTime: 0 });
      hapticSuccess();
      const next = [{ code, name: r.item.description, at: new Date().toISOString() }, ...recent.filter(x => x.code !== code)].slice(0, 8);
      setRecent(next);
      setItem(RECENT_KEY, next);
      navigateTo(SCREEN.itemDetail, { code });
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) {
        setNotFound(code);
      } else {
        toast.error(t('error.unknown'));
      }
    } finally {
      setBusy(false);
    }
  }, [qc, recent, t]);

  return {
    recent, manual, setManual, notFound, busy, open,
    scan: useCallback(async () => { const c = await scanBarcode(); if (c) { await open(c); } }, [open]),
    submitManual: useCallback(() => { open(manual); setManual(''); }, [open, manual]),
  };
}

/** inventory.item.detail - item card, stock by location, who holds it, history; action buttons by permission. */
export function useItemDetailViewModel(code: string) {
  const nav = useAppNavigation();
  const q = useItemLookup(code);
  return {
    data: q.data, loading: q.isLoading, error: q.isError, retry: q.refetch, goBack: nav.goBack,
    canSeeRate: usePermission(P.FINANCE_AMOUNTS),
    canIssue: usePermission(P.INV_ISSUE), canReturn: usePermission(P.INV_RETURN), canTransfer: usePermission(P.TRANSFER_REQUEST),
    issue: useCallback(() => navigateTo(SCREEN.issue, { code }), [code]),
    returnItem: useCallback(() => navigateTo(SCREEN.returnItem, { code }), [code]),
    reportLost: useCallback(() => navigateTo(SCREEN.returnItem, { code, condition: 'LOST' }), [code]),
    transfer: useCallback(() => navigateTo(SCREEN.transfers, { itemId: q.data?.item.id }), [q.data]),
  };
}

export type StockChip = 'ALL' | 'LOW' | 'OUT' | 'IDLE';

/** inventory.stock - searchable list with chips Low / Out / Idle and a store filter. */
export function useStockViewModel() {
  const [search, setSearch] = useState('');
  const [chip, setChip] = useState<StockChip>('ALL');
  const [storeId, setStoreId] = useState<string | undefined>();
  const [category, setCategory] = useState<string | undefined>();
  const cfg = useAppConfigQuery();
  const stores = useMyStores();
  const q = useItems({ search: search.trim() || undefined, category, storeId, lowStock: chip === 'LOW', outOfStock: chip === 'OUT', idle: chip === 'IDLE', pageSize: 100 });
  const base = useItems({ pageSize: 100 });
  const categories = useMemo(() => Array.from(new Set((base.data?.items ?? []).map(i => i.category))).sort(), [base.data]);
  const lowQty = cfg.data?.inventory.lowStockQty ?? 3;
  return {
    items: (q.data?.items ?? []) as ItemView[], total: q.data?.total ?? 0, search, setSearch, chip, setChip, storeId, setStoreId, category, setCategory, stores: stores.options, categories,
    badge: (i: ItemView) => stockBadge(i.available, lowQty), loading: q.isLoading, error: q.isError, refreshing: q.isRefetching, refetch: q.refetch,
    open: useCallback((i: ItemView) => navigateTo(SCREEN.itemDetail, { code: i.barcode }), []),
  };
}
