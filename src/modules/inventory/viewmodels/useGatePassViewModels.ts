import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppNavigation, navigateTo, SCREEN } from '@/core/navigation';
import { usePermission } from '@/core/permissions';
import { P } from '@/core/permissions/permissions';
import { hapticSuccess } from '@/core/services/camera';
import { printToPdf } from '@/core/services/files';
import { callNumber } from '@/core/services/phone';
import { scheduleLocal } from '@/core/services/notifications';
import { shareFile } from '@/core/services/share';
import { toast } from '@/core/ui/toastStore';
import { nowISO } from '@/core/utils/date';
import { useDecidePurchaseRequest, useGatePass, usePurchaseRequests, useRepairReceived, useRepairs, useReturnables } from '@/data/queries';
import { gatePassState } from '@/domain/rules';
import { gatePassHtml } from '../services/gatePassPdf';
import { errText } from './prHelpers';

/** inventory.gatepass.view - the pass, its validity countdown and share/print. */
export function useGatePassViewModel(id: string) {
  const { t } = useTranslation();
  const nav = useAppNavigation();
  const q = useGatePass(id);
  const showValue = usePermission(P.FINANCE_AMOUNTS);
  const g = q.data;
  const state = useMemo(() => (g ? gatePassState(g.validUntil, nowISO()) : null), [g]);
  const share = useCallback(async () => {
    if (!g) { return; }
    try {
      const path = await printToPdf(gatePassHtml(g, {
        title: t('inv.gp.title'), validUntil: t('inv.gp.validUntil'), from: t('inv.tr.from'), to: t('inv.tr.to'), item: t('inv.item'), hsn: t('inv.gp.hsn'), qty: t('inv.qty'), value: t('inv.tr.value'),
        transporter: t('inv.tr.transporter'), vehicle: t('inv.tr.vehicleNo'), eway: t('inv.tr.eway'), returnable: t('inv.tr.returnable'), nonReturnable: t('inv.gp.nonReturnable'), expired: t('inv.gp.expired'),
      }, showValue), `gatepass-${g.number.replace(/\W+/g, '-')}`);
      await shareFile(path, 'application/pdf', g.number);
    } catch (e) {
      toast.error(errText(e, t));
    }
  }, [g, t, showValue]);
  return { g, state, showValue, loading: q.isLoading, error: q.isError, retry: q.refetch, goBack: nav.goBack, share, openTransfer: () => g && navigateTo(SCREEN.transferDetail, { id: g.transferId }) };
}

/** inventory.returnables - overdue returnables; Remind = local notification + call holder. */
export function useReturnablesViewModel() {
  const { t } = useTranslation();
  const nav = useAppNavigation();
  const q = useReturnables(true);
  const rows = useMemo(() => [...(q.data ?? [])].sort((a, b) => b.daysOverdue - a.daysOverdue), [q.data]);

  const remind = useCallback(async (id: string, itemName: string, holder: string) => {
    try {
      await scheduleLocal({ id: `ret-${id}`, title: t('inv.ret.remindTitle', { item: itemName }), body: t('inv.ret.remindBody', { holder }), at: new Date(Date.now() + 60 * 60_000), data: { screen: SCREEN.returnables } });
      toast.success(t('inv.ret.reminderSet'));
    } catch {
      toast.error(t('error.unknown'));
    }
  }, [t]);
  return { rows, loading: q.isLoading, error: q.isError, refreshing: q.isRefetching, refetch: q.refetch, goBack: nav.goBack, remind, call: (p: string) => callNumber(p) };
}

/** inventory.repairs - items out for repair; mark received back / replaced. */
export function useRepairsViewModel() {
  const { t } = useTranslation();
  const q = useRepairs('SENT');
  const done = useRepairReceived();
  const canAct = usePermission(P.INV_REPAIR);
  const [target, setTarget] = useState<string | null>(null);
  const [status, setStatus] = useState<'RECEIVED_BACK' | 'REPLACED'>('RECEIVED_BACK');
  const [oldPartNo, setOld] = useState('');
  const [newPartNo, setNew] = useState('');
  const [warranty, setWarranty] = useState('');
  const [battery, setBattery] = useState('');
  const [error, setError] = useState<string | undefined>();
  const row = (q.data ?? []).find(r => r.id === target);
  const isBattery = !!row?.itemName.toLowerCase().includes('battery');

  const close = () => { setTarget(null); setOld(''); setNew(''); setWarranty(''); setBattery(''); setError(undefined); setStatus('RECEIVED_BACK'); };
  const submit = useCallback(async () => {
    if (!target) { return; }
    if (status === 'REPLACED' && (!oldPartNo.trim() || !newPartNo.trim() || (isBattery && !battery.trim()))) { setError(t('validation.required')); return; }
    try {
      await done.mutateAsync({ id: target, status, oldPartNo: oldPartNo.trim() || undefined, newPartNo: newPartNo.trim() || undefined, warrantyClaim: warranty.trim() || undefined, batterySerial: battery.trim() || undefined });
      hapticSuccess();
      toast.success(t('inv.rep.done'));
      close();
    } catch (e) {
      toast.error(errText(e, t));
    }
  }, [target, status, oldPartNo, newPartNo, warranty, battery, isBattery, done, t]);
  return {
    rows: q.data ?? [], loading: q.isLoading, error: q.isError, refreshing: q.isRefetching, refetch: q.refetch, canAct,
    row, open: setTarget, close, status, setStatus, oldPartNo, setOld, newPartNo, setNew, warranty, setWarranty, battery, setBattery, isBattery, formError: error, submit, submitting: done.isPending,
  };
}

/** inventory.pr.detail - purchase request with approve / reject (opened from the Approvals inbox). */
export function usePrDetailViewModel(id: string) {
  const { t } = useTranslation();
  const nav = useAppNavigation();
  const q = usePurchaseRequests();
  const decide = useDecidePurchaseRequest();
  const canDecide = usePermission(P.PURCHASE_APPROVE);
  const [sheet, setSheet] = useState(false);
  const pr = (q.data ?? []).find(r => r.id === id);
  const submit = useCallback(async (action: 'APPROVE' | 'REJECT', remark: string) => {
    try {
      await decide.mutateAsync({ id, action, remark: remark || undefined });
      hapticSuccess();
      toast.success(t(action === 'APPROVE' ? 'approval.approved' : 'approval.rejected'));
      setSheet(false);
      nav.goBack();
    } catch (e) {
      toast.error(errText(e, t));
    }
  }, [id, decide, t, nav]);
  return { pr, loading: q.isLoading, error: q.isError, retry: q.refetch, goBack: nav.goBack, canDecide: canDecide && pr?.status === 'PENDING', sheet, openSheet: () => setSheet(true), closeSheet: () => setSheet(false), submit, submitting: decide.isPending };
}
