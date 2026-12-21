import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { navigateTo, SCREEN, useAppNavigation } from '@/core/navigation';
import { printToPdf } from '@/core/services/files';
import { shareFile } from '@/core/services/share';
import { toast } from '@/core/ui/toastStore';
import { useMyVehicleDocs, usePayslip, usePayslips } from '@/data/queries';
import { VehicleDocView } from '@/domain/models/views';
import { openWhatsApp } from '@/core/services/phone';
import { useSessionStore } from '@/core/session';
import { payslipHtml, vehicleDocHtml } from '../services/pdfTemplates';

/** accounts.payslip.list - own payslips, newest first. */
export function usePayslipListViewModel() {
  const q = usePayslips();
  return { rows: q.data ?? [], loading: q.isLoading, error: q.isError, refreshing: q.isRefetching, refetch: q.refetch, open: useCallback((id: string) => navigateTo(SCREEN.payslipDetail, { id }), []) };
}

/** accounts.payslip.detail - earnings / deductions / net + Download-Share PDF. */
export function usePayslipDetailViewModel(id: string) {
  const { t } = useTranslation();
  const nav = useAppNavigation();
  const q = usePayslip(id);
  const share = useCallback(async () => {
    if (!q.data) {
      return;
    }
    try {
      const path = await printToPdf(payslipHtml(q.data, {
        title: t('payslip.title'), employee: t('payslip.employee'), month: t('payslip.month'), attendance: t('payslip.attendance'), earnings: t('payslip.earnings'),
        deductions: t('payslip.deductions'), net: t('payslip.net'), increment: t('payslip.increment'),
      }), `payslip-${q.data.month}`);
      await shareFile(path, 'application/pdf', t('payslip.title'));
    } catch {
      toast.error(t('error.unknown'));
    }
  }, [q.data, t]);
  return { data: q.data, loading: q.isLoading, error: q.isError, retry: q.refetch, share, goBack: nav.goBack };
}

/** accounts.driverdocs - my vehicles' documents; third-party certificate can be shared to WhatsApp. */
export function useDriverDocsViewModel() {
  const { t } = useTranslation();
  const q = useMyVehicleDocs();
  const phone = useSessionStore(s => s.user?.phone);
  const share = useCallback(async (d: VehicleDocView) => {
    try {
      const path = await printToPdf(vehicleDocHtml(d, t(`vehicle.doc.${d.type}`)), `${d.type}-${d.vehicleName}`);
      const ok = await shareFile(path, 'application/pdf', t(`vehicle.doc.${d.type}`));
      if (!ok && phone) {
        await openWhatsApp(phone, `${t(`vehicle.doc.${d.type}`)} – ${d.vehicleName}`);
      }
    } catch {
      if (phone) {
        await openWhatsApp(phone, `${t(`vehicle.doc.${d.type}`)} – ${d.vehicleName}`);
      } else {
        toast.error(t('error.unknown'));
      }
    }
  }, [t, phone]);
  const byVehicle = (q.data ?? []).reduce<Record<string, { name: string; regNo?: string; docs: VehicleDocView[] }>>((acc, d) => {
    acc[d.vehicleId] = acc[d.vehicleId] ?? { name: d.vehicleName, regNo: d.regNo, docs: [] };
    acc[d.vehicleId].docs.push(d);
    return acc;
  }, {});
  const vehicles = Object.entries(byVehicle).map(([id, v]) => ({ id, ...v, docs: [...v.docs].sort((a, b) => (a.type === 'THIRD_PARTY' ? -1 : b.type === 'THIRD_PARTY' ? 1 : 0)) }));
  return { vehicles, loading: q.isLoading, error: q.isError, refreshing: q.isRefetching, refetch: q.refetch, share };
}
