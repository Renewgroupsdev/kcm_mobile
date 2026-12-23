import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FormValues } from '@/components/dynamic-form/types';
import { ApiError } from '@/core/api';
import { navigateTo, SCREEN, useAppNavigation } from '@/core/navigation';
import { usePermission } from '@/core/permissions';
import { P } from '@/core/permissions/permissions';
import { hapticSuccess } from '@/core/services/camera';
import { useSessionStore } from '@/core/session';
import { toast } from '@/core/ui/toastStore';
import { istDate } from '@/core/utils/date';
import { useAddLift, useFormSchema, useOptionsLoader, useVehicleTab } from '@/data/queries';
import { VehicleLiftsTab } from '@/domain/models';
import { Period, periodRange, PERIODS } from '../services/periods';

/** accounts.vehicle.lift.add - server-driven 'liftRecord' form: which crane, what was lifted, how many tons. Site / operator come from the vehicle. */
export function useLiftAddViewModel(vehicleId?: string) {
  const { t } = useTranslation();
  const nav = useAppNavigation();
  const schema = useFormSchema('liftRecord');
  const add = useAddLift();
  const permissions = useSessionStore(s => s.user?.permissions ?? []);
  const loadOptions = useOptionsLoader();
  const [error, setError] = useState<string | null>(null);

  const submit = useCallback(async (v: FormValues) => {
    setError(null);
    const id = String(v.vehicleId ?? '');
    if (!id) {
      return setError(t('validation.required'));
    }
    if (istDate(String(v.date)) > istDate()) {
      return setError(t('error.futureDate'));
    }
    try {
      await add.mutateAsync({
        id, input: { date: String(v.date), load: String(v.load).trim(), tons: Number(v.tons), lifts: v.lifts ? Number(v.lifts) : undefined, remark: v.remark ? String(v.remark) : undefined, photo: v.photo as never },
      });
      hapticSuccess();
      toast.success(t('lift.saved', { tons: Number(v.tons) }));
      nav.goBack();
    } catch (e) {
      setError(e instanceof ApiError ? t(e.messageKey, (e.details ?? {}) as Record<string, string>) : t('error.unknown'));
    }
  }, [add, t, nav]);

  return {
    schema: schema.data, loading: schema.isLoading, isError: schema.isError, retry: schema.refetch, submit, submitting: add.isPending, error, permissions, loadOptions, goBack: nav.goBack,
    initialValues: useMemo(() => ({ date: new Date().toISOString(), vehicleId } as FormValues), [vehicleId]),
  };
}

/** Vehicle "Lift record" tab: tons lifted in a period, newest first, and the add button (front office). */
export function useVehicleLiftsViewModel(id: string) {
  const [period, setPeriod] = useState<Period>('THIS_MONTH');
  const q = useVehicleTab<VehicleLiftsTab>(id, 'lifts', period === 'ALL' ? {} : periodRange(period));
  const canAdd = usePermission(P.LIFT_ADD);
  return {
    period, setPeriod, periods: PERIODS, data: q.data, loading: q.isLoading, error: q.isError, refetch: q.refetch, canAdd,
    add: useCallback(() => navigateTo(SCREEN.liftAdd, { vehicleId: id }), [id]),
  };
}
