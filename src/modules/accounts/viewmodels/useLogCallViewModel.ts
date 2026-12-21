import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FormValues } from '@/components/dynamic-form/types';
import { ApiError } from '@/core/api';
import { useAppNavigation } from '@/core/navigation';
import { useSessionStore } from '@/core/session';
import { toast } from '@/core/ui/toastStore';
import { useCustomerFollowUp, useFormSchema, useLogCall } from '@/data/queries';
import { CallResult } from '@/domain/models';
import { runReminders } from '@/core/services/reminders';

/** Log call result sheet: DynamicForm `callResult` + server validation + local reminders. */
export function useLogCallViewModel(customerId: string) {
  const nav = useAppNavigation();
  const { t } = useTranslation();
  const schema = useFormSchema('callResult');
  const customer = useCustomerFollowUp(customerId);
  const log = useLogCall();
  const permissions = useSessionStore(s => s.user?.permissions ?? []);
  const [error, setError] = useState<string | null>(null);

  const submit = useCallback(async (v: FormValues) => {
    setError(null);
    try {
      const callbackAt = v.callbackAt ? String(v.callbackAt) : undefined;
      const promisedDate = v.promisedDate ? String(v.promisedDate) : undefined;
      await log.mutateAsync({
        customerId, result: v.result as CallResult, remark: String(v.remark ?? ''),
        promisedDate, promisedAmount: v.promisedAmount ? Number(v.promisedAmount) : undefined, callbackAt,
      });
      runReminders().catch(() => undefined); // picks up the new call-back / promised date
      toast.success(t('followup.saved'));
      nav.goBack();
    } catch (e) {
      setError(e instanceof ApiError ? t(e.messageKey, (e.details ?? {}) as Record<string, string>) : t('error.unknown'));
    }
  }, [log, customerId, t, nav]);

  return {
    schema: schema.data, customer: customer.data, loading: schema.isLoading || customer.isLoading, isError: schema.isError,
    retry: schema.refetch, submit, submitting: log.isPending, error, permissions, goBack: nav.goBack,
    initialValues: { result: 'PROMISED' } as FormValues,
  };
}
