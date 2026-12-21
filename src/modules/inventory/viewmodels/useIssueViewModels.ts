import { useCallback, useEffect, useMemo, useState } from 'react';
import { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { ApiError } from '@/core/api';
import { navigateTo, SCREEN, useAppNavigation } from '@/core/navigation';
import { hapticSuccess, scanBarcode } from '@/core/services/camera';
import { printToPdf } from '@/core/services/files';
import { shareFile } from '@/core/services/share';
import { toast } from '@/core/ui/toastStore';
import { formatDateTime } from '@/core/utils/date';
import { useIssueDiesel, useIssueStock, useItemLookup, useItemStock, useItems, useMasterRaw, useReturnStock } from '@/data/queries';
import { IssueTarget, Photo, ReturnCondition, StockIssue } from '@/domain/models';
import { useMyStores } from './useStockViewModels';

export const errText = (e: unknown, t: TFunction): string => (e instanceof ApiError ? t(e.messageKey, (e.details ?? {}) as Record<string, string>) : t('error.unknown'));
export type TargetType = IssueTarget['type'];
const TARGET_MASTER: Record<TargetType, string> = { EMPLOYEE: 'employees', VEHICLE: 'vehicles', SITE: 'sites' };

/** inventory.issue - scan-first issue: live "Available", FIFO on the server, photo required, issue slip PDF. */
export function useIssueViewModel(code: string) {
  const { t } = useTranslation();
  const nav = useAppNavigation();
  const lookup = useItemLookup(code);
  const stores = useMyStores();
  const issue = useIssueStock();
  const [storeId, setStoreId] = useState<string | undefined>();
  const [qty, setQty] = useState<number | undefined>();
  const [toType, setToType] = useState<TargetType>('EMPLOYEE');
  const [toId, setToId] = useState<string | undefined>();
  const [purpose, setPurpose] = useState('');
  const [photo, setPhoto] = useState<Photo | undefined>();
  const [returnable, setReturnable] = useState<boolean | undefined>();
  const [expected, setExpected] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [slip, setSlip] = useState<StockIssue | null>(null);
  const targets = useMasterRaw(TARGET_MASTER[toType] + (toType === 'EMPLOYEE' ? '' : '?scope=mine'));

  useEffect(() => { if (!storeId && stores.options[0]) { setStoreId(stores.options[0].value); } }, [stores.options, storeId]);
  const item = lookup.data?.item;
  const isReturnable = returnable ?? item?.category === 'TOOLS';
  const available = lookup.data?.stock.find(s => s.storeId === storeId)?.qty ?? 0;

  const submit = useCallback(async () => {
    setError(null);
    if (!item || !storeId) {
      return;
    }
    if (!qty || qty < 1) {
      return setError(t('inv.qtyRequired'));
    }
    if (qty > available) {
      return setError(t('error.insufficientStock', { available, requested: qty }));
    }
    if (!toId) {
      return setError(t('inv.targetRequired'));
    }
    if (!photo) {
      return setError(t('validation.photoRequired'));
    }
    try {
      const r = await issue.mutateAsync({ itemId: item.id, storeId, qty, to: { type: toType, id: toId }, photo, purpose: purpose || undefined, returnable: isReturnable, expectedReturnDate: isReturnable ? expected : undefined });
      hapticSuccess();
      setSlip(r);
    } catch (e) {
      setError(errText(e, t));
      lookup.refetch(); // INSUFFICIENT_STOCK: show the new available quantity
    }
  }, [item, storeId, qty, available, toId, toType, photo, purpose, isReturnable, expected, issue, lookup, t]);

  const shareSlip = useCallback(async () => {
    if (!slip || !item) {
      return;
    }
    try {
      const who = targets.data?.find(o => o.value === slip.to.id)?.label ?? slip.to.id;
      const html = `<html><body style="font-family:sans-serif;padding:16px"><h1 style="color:#0B3C5D">KCM Enterprises</h1><h2>${t('inv.issueSlip')} ${slip.number}</h2>
        <p>${formatDateTime(slip.date)}</p><p><b>${item.description}</b> (${item.code})</p><p>${t('inv.qty')}: ${slip.qty} ${item.unit}</p><p>${t(`inv.target.${slip.to.type}`)}: ${who}</p>
        ${slip.purpose ? `<p>${slip.purpose}</p>` : ''}</body></html>`;
      const path = await printToPdf(html, `issue-${slip.number}`);
      await shareFile(path, 'application/pdf', slip.number);
    } catch {
      toast.error(t('error.unknown'));
    }
  }, [slip, item, targets.data, t]);

  return {
    item, loading: lookup.isLoading || stores.loading, loadError: lookup.isError, retry: lookup.refetch, stores: stores.options, storeId, setStoreId, available, qty, setQty,
    toType, setToType: (v: TargetType) => { setToType(v); setToId(undefined); }, toId, setToId, targets: (targets.data ?? []).map(o => ({ value: o.value, label: o.label ?? o.value })),
    purpose, setPurpose, photo, setPhoto, isReturnable, setReturnable, expected, setExpected, error, submitting: issue.isPending, submit, slip, shareSlip, goBack: nav.goBack,
    scanAnother: useCallback(() => navigateTo(SCREEN.scan), []),
  };
}

/** inventory.return - from = who holds it (auto-filled), qty <= held, condition OK | DAMAGED | LOST. */
export function useReturnViewModel(code: string, preset?: ReturnCondition) {
  const { t } = useTranslation();
  const nav = useAppNavigation();
  const lookup = useItemLookup(code);
  const stores = useMyStores();
  const ret = useReturnStock();
  const [holderKey, setHolderKey] = useState<string | undefined>();
  const [storeId, setStoreId] = useState<string | undefined>();
  const [qty, setQty] = useState<number | undefined>(1);
  const [condition, setCondition] = useState<ReturnCondition>(preset ?? 'OK');
  const [remark, setRemark] = useState('');
  const [photo, setPhoto] = useState<Photo | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<ReturnCondition | null>(null);

  useEffect(() => { if (!storeId && stores.options[0]) { setStoreId(stores.options[0].value); } }, [stores.options, storeId]);
  const holders = useMemo(() => lookup.data?.holders ?? [], [lookup.data]);
  const key = (h: { target: IssueTarget }) => `${h.target.type}:${h.target.id}`;
  const holder = holders.find(h => key(h) === holderKey) ?? holders[0];

  const submit = useCallback(async () => {
    setError(null);
    if (!lookup.data || !holder || !storeId) {
      return setError(t('inv.nobodyHolds'));
    }
    if (!qty || qty < 1 || qty > holder.qty) {
      return setError(t('inv.returnMax', { max: holder.qty }));
    }
    if (condition !== 'OK' && !remark.trim()) {
      return setError(t(condition === 'LOST' ? 'inv.reasonRequired' : 'inv.problemRequired'));
    }
    if (condition === 'DAMAGED' && !photo) {
      return setError(t('validation.photoRequired'));
    }
    try {
      await ret.mutateAsync({ itemId: lookup.data.item.id, storeId, qty, from: holder.target, condition, remark: remark.trim() || undefined, photo });
      hapticSuccess();
      setDone(condition);
    } catch (e) {
      setError(errText(e, t));
    }
  }, [lookup.data, holder, storeId, qty, condition, remark, photo, ret, t]);

  return {
    item: lookup.data?.item, loading: lookup.isLoading, loadError: lookup.isError, retry: lookup.refetch, holders: holders.map(h => ({ key: key(h), label: `${h.targetName} (${h.qty})` })), holder, holderKey: holder ? key(holder) : undefined,
    setHolderKey, stores: stores.options, storeId, setStoreId, qty, setQty, condition, setCondition, remark, setRemark, photo, setPhoto, error, submitting: ret.isPending, submit, done, goBack: nav.goBack,
  };
}

/** inventory.diesel.issue - litres <= diesel stock of my store and <= tank capacity. */
export function useDieselIssueViewModel() {
  const { t } = useTranslation();
  const nav = useAppNavigation();
  const vehicles = useMasterRaw('vehicles');
  const stores = useMyStores();
  const diesel = useItems({ search: 'DIESEL', pageSize: 5 });
  const dieselItem = diesel.data?.items.find(i => i.code === 'DIESEL');
  const stock = useItemStock(dieselItem?.id ?? '');
  const issue = useIssueDiesel();
  const [vehicleId, setVehicleId] = useState<string | undefined>();
  const [storeId, setStoreId] = useState<string | undefined>();
  const [litres, setLitres] = useState<number | undefined>();
  const [hours, setHours] = useState<number | undefined>();
  const [photo, setPhoto] = useState<Photo | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => { if (!storeId && stores.options[0]) { setStoreId(stores.options[0].value); } }, [stores.options, storeId]);
  const available = stock.data?.find(s => s.storeId === storeId)?.qty ?? 0;
  const vehicleOpts = (vehicles.data ?? []).map(v => ({ value: v.value, label: v.label ?? v.value, meta: v.meta }));
  const capacity = Number(vehicleOpts.find(v => v.value === vehicleId)?.meta?.tankCapacityL ?? 0);

  const submit = useCallback(async () => {
    setError(null);
    if (!vehicleId || !storeId) {
      return setError(t('inv.vehicleRequired'));
    }
    if (!litres || litres < 1) {
      return setError(t('inv.qtyRequired'));
    }
    if (litres > available) {
      return setError(t('error.insufficientStock', { available, requested: litres }));
    }
    if (capacity && litres > capacity) {
      return setError(t('error.exceedsTank', { capacity }));
    }
    try {
      await issue.mutateAsync({ vehicleId, litres, storeId, engineHours: hours, meterPhoto: photo });
      hapticSuccess();
      setDone(true);
    } catch (e) {
      setError(errText(e, t));
    }
  }, [vehicleId, storeId, litres, available, capacity, hours, photo, issue, t]);

  return {
    vehicles: vehicleOpts, vehicleId, setVehicleId, stores: stores.options, storeId, setStoreId, litres, setLitres, hours, setHours, photo, setPhoto, available, capacity, error, submitting: issue.isPending, submit, done, goBack: nav.goBack,
    loading: vehicles.isLoading || stores.loading,
    scanVehicle: useCallback(async () => {
      const c = await scanBarcode();
      const hit = vehicleOpts.find(v => v.value === c || v.label.toLowerCase().includes((c ?? '').toLowerCase()));
      if (hit) { setVehicleId(hit.value); } else if (c) { toast.error(t('inv.vehicleNotFound')); }
    }, [vehicleOpts, t]),
  };
}
