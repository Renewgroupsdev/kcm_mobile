import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { ApiError } from '@/core/api';
import { navigateTo, SCREEN, useAppNavigation } from '@/core/navigation';
import { usePermission } from '@/core/permissions';
import { P } from '@/core/permissions/permissions';
import { hapticSuccess, scanBarcode } from '@/core/services/camera';
import { useSessionStore } from '@/core/session';
import { toast } from '@/core/ui/toastStore';
import { istDate, nowISO } from '@/core/utils/date';
import { qk, useCreatePurchaseRequest, useItems, useMasterRaw, usePurchaseRequests } from '@/data/queries';
import { repositories } from '@/data/repositories';
import { ItemView } from '@/domain/models/views';
import { StoreQty, transferSuggestion } from '@/domain/rules';
import { errText, useMyStoresForPr } from './prHelpers';

/** inventory.purchase - my purchase requests with status. */
export function usePrListViewModel() {
  const q = usePurchaseRequests();
  const canCreate = usePermission(P.INV_PURCHASE_REQ);
  return { rows: q.data ?? [], loading: q.isLoading, error: q.isError, refreshing: q.isRefetching, refetch: q.refetch, canCreate, create: useCallback(() => navigateTo(SCREEN.prCreate), []) };
}

export type Priority = 'LOW' | 'NORMAL' | 'URGENT';

/** inventory.pr.create - item by scan/search (no free text); stock is checked in all locations before sending. */
export function usePrCreateViewModel() {
  const { t } = useTranslation();
  const nav = useAppNavigation();
  const qc = useQueryClient();
  const create = useCreatePurchaseRequest();
  const sites = useMasterRaw('sites?scope=mine');
  const myStoreId = useMyStoresForPr();
  const [search, setSearch] = useState('');
  const [item, setItem] = useState<ItemView | null>(null);
  const [qty, setQty] = useState<number | undefined>();
  const [reason, setReason] = useState('');
  const [siteId, setSiteId] = useState<string | undefined>();
  const [required, setRequired] = useState<string | undefined>(nowISO());
  const [priority, setPriority] = useState<Priority>('NORMAL');
  const [remark, setRemark] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [suggest, setSuggest] = useState<StoreQty[] | null>(null);
  const results = useItems({ search: search.trim() || undefined, pageSize: 8 });
  const canTransfer = usePermission(P.TRANSFER_REQUEST);
  const userStore = useSessionStore(s => s.user?.scope.storeIds);

  const send = useCallback(async (confirmNoTransfer: boolean) => {
    if (!item || !qty || !siteId || !required) {
      return;
    }
    try {
      await create.mutateAsync({ itemId: item.id, qty, reason: [reason.trim(), remark.trim()].filter(Boolean).join(' – '), siteId, storeId: myStoreId, requiredDate: required, priority, confirmNoTransfer });
      hapticSuccess();
      toast.success(t('inv.prSent'));
      nav.goBack();
    } catch (e) {
      if (e instanceof ApiError && e.code === 'CONFLICT') {
        const loc = (e.details as { locations?: StoreQty[] } | undefined)?.locations ?? [];
        setSuggest(loc);
      } else {
        setError(errText(e, t));
      }
    }
  }, [item, qty, siteId, required, reason, remark, myStoreId, priority, create, nav, t]);

  const submit = useCallback(async () => {
    setError(null);
    if (!item) {
      return setError(t('inv.itemRequired'));
    }
    if (!qty || qty < 1) {
      return setError(t('inv.qtyRequired'));
    }
    if (!reason.trim()) {
      return setError(t('inv.reasonRequired'));
    }
    if (!siteId) {
      return setError(t('inv.siteRequired'));
    }
    if (!required || istDate(required) < istDate()) {
      return setError(t('error.pastDate'));
    }
    // Stock in any other location? -> offer a transfer first (doc 6.1).
    const stock = await qc.fetchQuery({ queryKey: qk.itemStock(item.id), queryFn: () => repositories.inventory.stock(item.id), staleTime: 0 });
    const other = transferSuggestion(stock.map(s => ({ storeId: s.storeId, storeName: s.storeName, qty: s.qty })), qty, myStoreId ?? '');
    if (other.length) {
      return setSuggest(other);
    }
    await send(false);
  }, [item, qty, reason, siteId, required, qc, myStoreId, send, t]);

  return {
    search, setSearch, results: results.data?.items ?? [], item, pick: (i: ItemView | null) => { setItem(i); setSearch(''); }, qty, setQty, reason, setReason, siteId, setSiteId, required, setRequired,
    sites: (sites.data ?? []).map(o => ({ value: o.value, label: o.label ?? o.value })), priority, setPriority, remark, setRemark, error, submitting: create.isPending, submit, goBack: nav.goBack,
    suggest, closeSuggest: () => setSuggest(null), canTransfer, userStore,
    requestTransfer: useCallback(() => { setSuggest(null); navigateTo(SCREEN.transfers, { itemId: item?.id, qty }); }, [item, qty]),
    stillRaise: useCallback(async () => { setSuggest(null); if (reason.trim().length < 5) { return setError(t('inv.reasonRequired')); } await send(true); }, [send, reason, t]),
    scanItem: useCallback(async () => {
      const c = await scanBarcode();
      if (!c) { return; }
      const r = await repositories.inventory.items({ search: c, pageSize: 1 });
      if (r.items[0]) { setItem(r.items[0]); } else { toast.error(t('inv.notFound')); }
    }, [t]),
  };
}
