import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError } from '@/core/api';
import { navigateTo, SCREEN, useAppNavigation } from '@/core/navigation';
import { usePermission } from '@/core/permissions';
import { P } from '@/core/permissions/permissions';
import { hapticSuccess } from '@/core/services/camera';
import { useSessionStore } from '@/core/session';
import { callNumber } from '@/core/services/phone';
import { toast } from '@/core/ui/toastStore';
import { FormValues } from '@/components/dynamic-form/types';
import { useAlert, useAlerts, useAskOperator, useFormSchema, useGiveAlertReason, useMapLayers } from '@/data/queries';
import { AlertStatus } from '@/domain/models';
import { AlertGroup } from '@/domain/rules';

const NO_PERMISSIONS: string[] = [];
export const ALERT_SEGMENTS: AlertStatus[] = ['OPEN', 'REASON_GIVEN', 'CLOSED'];
export const ALERT_GROUPS: AlertGroup[] = ['GPS', 'FUEL', 'IGNITION', 'DEVICE'];

/** tracking.alerts (office) - Open | Reason given | Closed, filter by type group and site. */
export function useAlertsViewModel() {
  const [status, setStatus] = useState<AlertStatus>('OPEN');
  const [group, setGroup] = useState<AlertGroup | undefined>();
  const [siteId, setSiteId] = useState<string | undefined>();
  const q = useAlerts({ status, group, siteId });
  const open = useAlerts({ status: 'OPEN' });
  const layers = useMapLayers();
  return {
    status, setStatus, group, setGroup, siteId, setSiteId, sites: layers.data?.sites ?? [], alerts: q.data ?? [], openCount: open.data?.length ?? 0,
    loading: q.isLoading, error: q.isError, refreshing: q.isRefetching, refetch: q.refetch,
    open: useCallback((id: string) => navigateTo(SCREEN.alertDetail, { id }), []),
  };
}

/** tracking.alert.detail - event on the map, values, operator call, ask for a reason, resolve with remark. */
export function useAlertDetailViewModel(id: string) {
  const { t } = useTranslation();
  const nav = useAppNavigation();
  const q = useAlert(id);
  const give = useGiveAlertReason();
  const ask = useAskOperator();
  const canResolve = usePermission(P.ALERT_RESOLVE);
  const canReason = usePermission(P.ALERT_REASON);
  const [sheet, setSheet] = useState(false);
  const schema = useFormSchema('alertResolve');
  const permissions = useSessionStore(s => s.user?.permissions) ?? NO_PERMISSIONS;
  const [error, setError] = useState<string | undefined>();
  const a = q.data;

  const resolve = useCallback(async (v: FormValues) => {
    try {
      await give.mutateAsync({ id, reason: String(v.reason), remark: String(v.remark ?? '').trim(), resolve: true });
      hapticSuccess();
      toast.success(t('track.alert.resolved'));
      setSheet(false);
      setError(undefined);
    } catch (e) {
      setError(t(e instanceof ApiError ? e.messageKey : 'error.unknown'));
    }
  }, [give, id, t]);
  const askOperator = useCallback(async () => {
    try {
      await ask.mutateAsync(id);
      toast.success(t('track.alert.asked'));
    } catch (e) {
      toast.error(t(e instanceof ApiError ? e.messageKey : 'error.unknown'));
    }
  }, [ask, id, t]);

  const pin = useMemo(() => (a ? { lat: a.location.lat, lng: a.location.lng } : undefined), [a]);
  return {
    a, pin, loading: q.isLoading, error: q.isError, retry: q.refetch, goBack: nav.goBack, canResolve: canResolve && a?.status !== 'CLOSED',
    canGiveReason: canReason && !canResolve && a?.status === 'OPEN', canAsk: canResolve && a?.status !== 'CLOSED' && !!a?.operatorPhone,
    sheet, openSheet: () => setSheet(true), closeSheet: () => setSheet(false), schema: schema.data, permissions, formError: error, resolve, resolving: give.isPending,
    askOperator, asking: ask.isPending, call: () => (a?.operatorPhone ? callNumber(a.operatorPhone) : Promise.resolve()),
    giveReason: () => navigateTo(SCREEN.alertReason, { id }), openVehicle: () => a && navigateTo(SCREEN.vehicleLive, { id: a.vehicleId }),
  };
}
