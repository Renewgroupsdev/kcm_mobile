import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { navigateTo, SCREEN, useAppNavigation } from '@/core/navigation';
import { hapticSuccess, scanBarcode } from '@/core/services/camera';
import { toast } from '@/core/ui/toastStore';
import { useAppConfigQuery, usePurchaseOrder, usePurchaseOrders, useReceiveGoods } from '@/data/queries';
import { GoodsReceipt, Photo } from '@/domain/models';
import { grnLineError, inventoryNeedsEway } from '@/domain/rules';
import { errText } from './prHelpers';

/** inventory.grn.list - purchase orders waiting for goods at my stores (OPEN / PARTIAL). */
export function useGrnListViewModel() {
  const q = usePurchaseOrders();
  const rows = useMemo(() => (q.data ?? []).filter(p => p.status !== 'CLOSED').map(p => {
    const ordered = p.lines.reduce((s, l) => s + l.qty, 0);
    const received = p.lines.reduce((s, l) => s + l.receivedQty, 0);
    return { po: p, ordered, received, progress: ordered ? received / ordered : 0 };
  }), [q.data]);
  return { rows, loading: q.isLoading, error: q.isError, refreshing: q.isRefetching, refetch: q.refetch, open: useCallback((id: string) => navigateTo(SCREEN.grnCreate, { poId: id }), []) };
}

export interface LineState { received: number; damaged: number; short: number; free: number; serials: string[]; ticked: boolean }
const empty: LineState = { received: 0, damaged: 0, short: 0, free: 0, serials: [], ticked: false };

/** inventory.grn.create - 3 steps: checklist -> lines -> photos + invoice. */
export function useGrnCreateViewModel(poId: string) {
  const { t } = useTranslation();
  const nav = useAppNavigation();
  const qc = useQueryClient();
  const po = usePurchaseOrder(poId);
  const cfg = useAppConfigQuery();
  const receive = useReceiveGoods();
  const [step, setStep] = useState(0);
  const [checklist, setChecklist] = useState<Record<string, boolean>>({});
  const [eway, setEway] = useState('');
  const [vehicleNo, setVehicleNo] = useState('');
  const [lines, setLines] = useState<Record<string, LineState>>({});
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [invoiceNo, setInvoiceNo] = useState('');
  const [remarks, setRemarks] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GoodsReceipt | null>(null);

  const get = (id: string): LineState => lines[id] ?? empty;
  const patch = (id: string, p: Partial<LineState>) => setLines(l => ({ ...l, [id]: { ...(l[id] ?? empty), ...p } }));
  const poLines = useMemo(() => po.data?.lines ?? [], [po.data]);
  const value = poLines.reduce((s, l) => s + l.qty * l.rate, 0);
  const needsEway = !!cfg.data && inventoryNeedsEway(value, cfg.data.eway);

  const lineErrors = useMemo(() => Object.fromEntries(poLines.map(l => {
    const s = lines[l.itemId] ?? empty;
    const e = grnLineError({ pending: l.pendingQty, received: s.received, damaged: s.damaged, short: s.short, free: s.free });
    const serialNeed = l.item?.isSerialized ? s.received - s.damaged : 0;
    const serialBad = serialNeed > 0 && s.serials.length !== serialNeed;
    return [l.itemId, e ?? (serialBad ? 'SERIALS' : null)];
  })), [poLines, lines]);

  const next = useCallback(() => {
    setError(null);
    if (step === 0 && needsEway && !eway.trim()) {
      return setError(t('error.supplierEwayRequired'));
    }
    if (step === 1) {
      if (!poLines.some(l => (lines[l.itemId]?.received ?? 0) + (lines[l.itemId]?.short ?? 0) > 0)) {
        return setError(t('inv.enterQty'));
      }
      const bad = Object.values(lineErrors).find(Boolean);
      if (bad) {
        return setError(t(`inv.grnErr.${bad}`));
      }
    }
    setStep(s => s + 1);
  }, [step, needsEway, eway, poLines, lines, lineErrors, t]);

  const submit = useCallback(async () => {
    setError(null);
    if (!invoiceNo.trim()) {
      return setError(t('inv.invoiceRequired'));
    }
    if (photos.length < 1) {
      return setError(t('validation.photoRequired'));
    }
    try {
      const r = await receive.mutateAsync({
        poId, invoiceNo: invoiceNo.trim(), vehicleNo: vehicleNo.trim() || undefined, supplierEwayNo: eway.trim() || undefined, checklist, remarks: remarks.trim() || undefined, photos,
        lines: poLines.filter(l => (lines[l.itemId]?.received ?? 0) + (lines[l.itemId]?.short ?? 0) + (lines[l.itemId]?.free ?? 0) > 0).map(l => {
          const s = lines[l.itemId] as LineState;
          return { itemId: l.itemId, receivedQty: s.received, damagedQty: s.damaged, shortQty: s.short, freeQty: s.free, serials: l.item?.isSerialized ? s.serials : undefined };
        }),
      });
      hapticSuccess();
      qc.invalidateQueries({ queryKey: ['purchaseOrders'] });
      setResult(r);
    } catch (e) {
      setError(errText(e, t));
    }
  }, [invoiceNo, photos, receive, poId, vehicleNo, eway, checklist, remarks, poLines, lines, qc, t]);

  return {
    po: po.data, loading: po.isLoading, loadError: po.isError, retry: po.refetch, step, setStep, back: () => setStep(s => Math.max(0, s - 1)), next, checklistKeys: cfg.data?.inventory.grnChecklist ?? [],
    checklist, toggle: (k: string) => setChecklist(c => ({ ...c, [k]: !c[k] })), eway, setEway, needsEway, vehicleNo, setVehicleNo, get, patch, lineErrors, photos, setPhotos, invoiceNo, setInvoiceNo,
    remarks, setRemarks, error, submitting: receive.isPending, submit, result, goBack: nav.goBack,
    addSerial: (id: string, sn: string) => {
      const v = sn.trim();
      if (!v) { return; }
      const all = Object.values(lines).flatMap(l => l.serials);
      if (all.includes(v)) { return toast.error(t('error.duplicateSerial', { serial: v })); }
      patch(id, { serials: [...get(id).serials, v] });
    },
    removeSerial: (id: string, sn: string) => patch(id, { serials: get(id).serials.filter(x => x !== sn) }),
    scanLine: useCallback(async () => {
      const c = await scanBarcode();
      const hit = poLines.find(l => l.item && (l.item.barcode === c || l.item.code === c));
      if (hit) { patch(hit.itemId, { ticked: true }); } else if (c) { toast.error(t('error.itemNotInPo')); }
    }, [poLines, t]),
  };
}
