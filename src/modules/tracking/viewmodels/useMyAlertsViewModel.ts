import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError } from '@/core/api';
import { navigateTo, SCREEN, useAppNavigation } from '@/core/navigation';
import { hapticSuccess } from '@/core/services/camera';
import { useSessionStore } from '@/core/session';
import { toast } from '@/core/ui/toastStore';
import { useAlert, useAlerts, useFormSchema, useGiveAlertReason } from '@/data/queries';
import { FormValues } from '@/components/dynamic-form/types';

/** Open alerts for my vehicle(s) (server scopes by vehicle). */
export function useMyAlertsViewModel() {
  const q = useAlerts('OPEN');
  const permissions = useSessionStore(s => s.user?.permissions ?? []);
  return { alerts: q.data ?? [], loading: q.isLoading, error: q.isError, refetch: q.refetch, refreshing: q.isRefetching, permissions, open: (id: string) => navigateTo(SCREEN.alertReason, { id }) };
}

/** Reason form for one alert (formId 'alertReason'). Status becomes REASON_GIVEN. */
export function useAlertReasonViewModel(id: string) {
  const { t } = useTranslation();
  const nav = useAppNavigation();
  const alert = useAlert(id);
  const schema = useFormSchema('alertReason');
  const give = useGiveAlertReason();
  const permissions = useSessionStore(s => s.user?.permissions ?? []);
  const [error, setError] = useState<string | null>(null);
  const submit = useCallback(async (v: FormValues) => {
    try {
      await give.mutateAsync({ id, reason: String(v.reason), remark: String(v.remark ?? '') });
      hapticSuccess();
      toast.success(t('alertReason.saved'));
      nav.goBack();
    } catch (e) {
      setError(t(e instanceof ApiError ? e.messageKey : 'error.unknown'));
    }
  }, [give, id, t, nav]);
  return { alert: alert.data, schema: schema.data, loading: alert.isLoading || schema.isLoading, isError: alert.isError || schema.isError, retry: alert.refetch, submit, submitting: give.isPending, error, permissions, goBack: nav.goBack };
}
