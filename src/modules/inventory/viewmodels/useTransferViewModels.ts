import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { navigateTo, SCREEN, useAppNavigation } from '@/core/navigation';
import { usePermission } from '@/core/permissions';
import { P } from '@/core/permissions/permissions';
import { hapticSuccess, scanBarcode } from '@/core/services/camera';
import { useSessionStore } from '@/core/session';
import { toast } from '@/core/ui/toastStore';
import { nowISO } from '@/core/utils/date';
import {
  qk, useAppConfigQuery, useApproveTransfer, useCreateTransfer, useDispatchTransfer, useItems, useMasterRaw, useReceiveTransfer, useTransfer, useTransfers,
} from '@/data/queries';
import { repositories } from '@/data/repositories';
import { Photo, TransferLine } from '@/domain/models';
import { ItemView, TransferView } from '@/domain/models/views';
import { canTransfer, gatePassState, inventoryNeedsEway } from '@/domain/rules';
import { errText } from './prHelpers';
import { useMyStores } from './useStockViewModels';

export type TransferSegment = 'TO_DISPATCH' | 'INCOMING' | 'MINE' | 'ALL';

function useScopeHelpers() {
  const user = useSessionStore(s => s.user);
  const storeIds = user?.scope.storeIds;
  const inScope = useCallback((id: string) => storeIds === '*' || !!storeIds?.includes(id), [storeIds]);
  return { user, inScope };
}

/** inventory.transfers - segments To dispatch | Incoming | My requests | All, with counts for the tab badge. */
export function useTransferListViewModel() {
  const { user, inScope } = useScopeHelpers();
  const q = useTransfers();
  const [segment, setSegment] = useState<TransferSegment>('TO_DISPATCH');
  const canRequest = usePermission(P.TRANSFER_REQUEST);
  const showAmounts = usePermission(P.FINANCE_AMOUNTS);
  const all = useMemo(() => q.data ?? [], [q.data]);

  const filters = useMemo<Record<TransferSegment, (t: TransferView) => boolean>>(() => ({
    TO_DISPATCH: t => t.status === 'APPROVED' && inScope(t.fromStoreId),
    INCOMING: t => (t.status === 'IN_TRANSIT' || t.status === 'DISPATCHED') && inScope(t.toStoreId),
    MINE: t => t.requestedBy === user?.id,
    ALL: () => true,
  }), [inScope, user?.id]);
  const counts = useMemo(() => ({
    TO_DISPATCH: all.filter(filters.TO_DISPATCH).length, INCOMING: all.filter(filters.INCOMING).length, MINE: all.filter(filters.MINE).length, ALL: all.length,
  }), [all, filters]);
  const now = nowISO();
  const rows = useMemo(() => all.filter(filters[segment]).map(t => ({ ...t, pass: t.gatePass && t.status === 'IN_TRANSIT' ? gatePassState(t.gatePass.validUntil, now) : null })), [all, filters, segment, now]);

  return {
    rows, segment, setSegment, counts, canRequest, showAmounts,
    loading: q.isLoading, error: q.isError, refreshing: q.isRefetching, refetch: q.refetch,
    open: useCallback((id: string) => navigateTo(SCREEN.transferDetail, { id }), []),
    create: useCallback(() => navigateTo(SCREEN.transferCreate), []),
  };
}

export interface DraftLine { item: ItemView | { id: string; description: string; unit: string; rate: number }; qty?: number; available?: number }

/** inventory.transfer.create - from/to, lines (scan or search, qty checked against the from-location), returnable, transporter. */
export function useTransferCreateViewModel() {
  const { t } = useTranslation();
  const nav = useAppNavigation();
  const create = useCreateTransfer();
  const cfg = useAppConfigQuery();
  const mine = useMyStores();
  const all = useMasterRaw('stores');
  const [fromStoreId, setFrom] = useState<string | undefined>();
  const [toStoreId, setTo] = useState<string | undefined>();
  const [lines, setLines] = useState<DraftLine[]>([]);
  const [search, setSearch] = useState('');
  const [returnable, setReturnable] = useState(false);
  const [returnDueDate, setDue] = useState<string | undefined>();
  const [transporter, setTransporter] = useState('');
  const [vehicleNo, setVehicleNo] = useState('');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const found = useItems({ search: search.trim() || undefined, pageSize: 6 });
  const from = fromStoreId ?? (mine.options.length === 1 ? mine.options[0].value : undefined);

  const stockAt = useCallback(async (itemId: string, store?: string) => {
    if (!store) { return undefined; }
    const s = await repositories.inventory.stock(itemId);
    return s.find(x => x.storeId === store)?.qty ?? 0;
  }, []);

  const addItem = useCallback(async (item: DraftLine['item']) => {
    if (lines.some(l => l.item.id === item.id)) { return; }
    const available = await stockAt(item.id, from);
    setLines(v => [...v, { item, qty: 1, available }]);
    setSearch('');
  }, [lines, stockAt, from]);
  const changeFrom = useCallback(async (v: string) => {
    setFrom(v);
    const next = await Promise.all(lines.map(async l => ({ ...l, available: await stockAt(l.item.id, v) })));
    setLines(next);
  }, [lines, stockAt]);
  const scan = useCallback(async () => {
    const code = await scanBarcode();
    if (!code) { return; }
    try {
      const r = await repositories.inventory.byBarcode(code);
      await addItem({ id: r.item.id, description: r.item.description, unit: r.item.unit, rate: r.item.rate });
    } catch {
      toast.error(t('inv.notFound'));
    }
  }, [addItem, t]);

  const value = useMemo(() => lines.reduce((s, l) => s + (l.qty ?? 0) * l.item.rate, 0), [lines]);
  const needsEway = !!cfg.data && inventoryNeedsEway(value, cfg.data.eway);

  const validate = useCallback(() => {
    const e: Record<string, string> = {};
    if (!from) { e.from = t('validation.required'); }
    if (!toStoreId) { e.to = t('validation.required'); }
    if (from && from === toStoreId) { e.to = t('inv.tr.sameStore'); }
    if (!lines.length) { e.lines = t('inv.tr.noLines'); }
    lines.forEach(l => {
      if (!l.qty || l.qty <= 0) { e[l.item.id] = t('validation.required'); } else if (l.available !== undefined && l.qty > l.available) { e[l.item.id] = t('inv.tr.overStock', { n: l.available }); }
    });
    if (returnable && !returnDueDate) { e.due = t('validation.required'); }
    setErrors(e);
    return Object.keys(e).length === 0;
  }, [from, toStoreId, lines, returnable, returnDueDate, t]);

  const submit = useCallback(async () => {
    if (!validate() || !from || !toStoreId) { return; }
    try {
      const r = await create.mutateAsync({
        fromStoreId: from, toStoreId, lines: lines.map(l => ({ itemId: l.item.id, qty: l.qty as number })), returnable, returnDueDate: returnable ? returnDueDate : undefined,
        transporter: transporter.trim() || undefined, vehicleNo: vehicleNo.trim() || undefined, reason: reason.trim() || undefined,
      });
      hapticSuccess();
      toast.success(t('inv.tr.sent', { no: r.number }));
      nav.goBack();
    } catch (e) {
      toast.error(errText(e, t));
    }
  }, [validate, from, toStoreId, lines, returnable, returnDueDate, transporter, vehicleNo, reason, create, nav, t]);

  return {
    from, toStoreId, setTo, changeFrom, fromOptions: mine.options, toOptions: (all.data ?? []).filter(o => o.value !== from).map(o => ({ value: o.value, label: o.label ?? o.value })),
    lines, setQty: (id: string, qty?: number) => setLines(v => v.map(l => (l.item.id === id ? { ...l, qty } : l))), remove: (id: string) => setLines(v => v.filter(l => l.item.id !== id)),
    search, setSearch, results: search.trim() ? found.data?.items ?? [] : [], addItem, scan,
    returnable, setReturnable, returnDueDate, setDue, transporter, setTransporter, vehicleNo, setVehicleNo, reason, setReason,
    value, needsEway, errors, submit, submitting: create.isPending, goBack: nav.goBack,
  };
}

export type DetailSheet = 'decide' | 'dispatch' | 'receive' | null;
export interface ReceiveLineState { received: number; damaged: number }

/** inventory.transfer.detail - stepper, lines, and the action the user's role + location allows right now. */
export function useTransferDetailViewModel(id: string) {
  const { t } = useTranslation();
  const nav = useAppNavigation();
  const qc = useQueryClient();
  const { inScope } = useScopeHelpers();
  const q = useTransfer(id);
  const tr = q.data;
  const approve = useApproveTransfer();
  const dispatch = useDispatchTransfer();
  const receive = useReceiveTransfer();
  const mayApprove = usePermission(P.TRANSFER_APPROVE);
  const mayDispatch = usePermission(P.TRANSFER_DISPATCH);
  const mayReceive = usePermission(P.TRANSFER_RECEIVE);
  const showAmounts = usePermission(P.FINANCE_AMOUNTS);
  const [sheet, setSheet] = useState<DetailSheet>(null);
  const [photo, setPhoto] = useState<Photo | undefined>();
  const [eway, setEway] = useState('');
  const [remark, setRemark] = useState('');
  const [recv, setRecv] = useState<Record<string, ReceiveLineState>>({});

  const can = {
    decide: !!tr && mayApprove && canTransfer(tr.status, 'APPROVE'),
    dispatch: !!tr && mayDispatch && inScope(tr.fromStoreId) && canTransfer(tr.status, 'DISPATCH'),
    receive: !!tr && mayReceive && inScope(tr.toStoreId) && canTransfer(tr.status, 'RECEIVE'),
  };
  const line = (itemId: string, qty: number): ReceiveLineState => recv[itemId] ?? { received: qty, damaged: 0 };
  const discrepancy = (tr?.lines ?? []).some(l => { const s = line(l.itemId, l.qty); return s.received + s.damaged !== l.qty || s.damaged > 0; });
  const steps = useMemo(() => {
    const st = tr?.status;
    const done = (b: boolean) => (b ? 'approved' as const : 'pending' as const);
    const rejected = st === 'REJECTED';
    return [
      { label: t('inv.tr.step.requested'), state: 'approved' as const },
      { label: t('inv.tr.step.approval'), state: rejected ? 'rejected' as const : st === 'REQUESTED' ? 'current' as const : 'approved' as const },
      { label: t('inv.tr.step.dispatch'), state: st === 'APPROVED' ? 'current' as const : done(st === 'IN_TRANSIT' || st === 'DISPATCHED' || st === 'COMPLETED') },
      { label: t('inv.tr.step.receive'), state: st === 'IN_TRANSIT' || st === 'DISPATCHED' ? 'current' as const : done(st === 'COMPLETED') },
    ];
  }, [tr?.status, t]);

  const close = () => { setSheet(null); setPhoto(undefined); setRemark(''); };
  const run = useCallback(async (fn: () => Promise<unknown>, ok: string) => {
    try {
      await fn();
      hapticSuccess();
      toast.success(t(ok));
      close();
      qc.invalidateQueries({ queryKey: qk.transfer(id) });
    } catch (e) {
      toast.error(errText(e, t));
    }
  }, [t, qc, id]);

  return {
    tr, loading: q.isLoading, error: q.isError, retry: q.refetch, goBack: nav.goBack, steps, can, showAmounts, sheet, close, open: (s: DetailSheet) => setSheet(s),
    photo, setPhoto, eway, setEway, remark, setRemark, line, setLine: (itemId: string, v: Partial<ReceiveLineState>, qty: number) => setRecv(r => ({ ...r, [itemId]: { ...line(itemId, qty), ...v } })), discrepancy,
    busy: approve.isPending || dispatch.isPending || receive.isPending,
    decide: (action: 'APPROVE' | 'REJECT', rem: string) => run(() => approve.mutateAsync({ id, action, remark: rem || undefined }), action === 'APPROVE' ? 'approval.approved' : 'approval.rejected'),
    doDispatch: () => {
      if (!photo) { toast.error(t('validation.photoRequired')); return Promise.resolve(); }
      if (tr?.ewayRequired && !tr.ewayBillNo && !eway.trim()) { toast.error(t('inv.tr.ewayNeeded')); return Promise.resolve(); }
      return run(() => dispatch.mutateAsync({ id, input: { photo, ewayBillNo: eway.trim() || undefined } }), 'inv.tr.dispatched');
    },
    doReceive: () => {
      if (!tr) { return Promise.resolve(); }
      if (discrepancy && !photo) { toast.error(t('validation.photoRequired')); return Promise.resolve(); }
      const lines: TransferLine[] = tr.lines.map(l => { const s = line(l.itemId, l.qty); return { itemId: l.itemId, qty: l.qty, receivedQty: s.received, damagedQty: s.damaged }; });
      return run(() => receive.mutateAsync({ id, input: { lines, photo, remark: remark.trim() || undefined } }), 'inv.tr.received');
    },
    openGatePass: () => tr?.gatePassId && navigateTo(SCREEN.gatePass, { id: tr.gatePassId }),
  };
}
