import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError } from '@/core/api';
import { useAppNavigation } from '@/core/navigation';
import { usePermission } from '@/core/permissions/usePermission';
import { hapticSuccess } from '@/core/services/camera';
import { toast } from '@/core/ui/toastStore';
import { istDate, nowISO } from '@/core/utils/date';
import { useAddDieselBill, useAssignments, useFormSchema, useMasterRaw, useOptionsLoader } from '@/data/queries';
import { FormValues } from '@/components/dynamic-form/types';
import { Photo } from '@/domain/models';

/** Diesel bill entry: DynamicForm 'dieselEntry', tank-capacity check, my vehicle as default. */
export function useDieselEntryViewModel() {
  const { t } = useTranslation();
  const nav = useAppNavigation();
  const schema = useFormSchema('dieselEntry');
  const vehicles = useMasterRaw('vehicles?scope=mine');
  const assignments = useAssignments(istDate());
  const loadOptions = useOptionsLoader();
  const add = useAddDieselBill();
  const canEnter = usePermission('diesel.entry');
  const [error, setError] = useState<string | null>(null);

  const capacity = useMemo(() => Object.fromEntries((vehicles.data ?? []).map(v => [v.value, Number(v.meta?.tankCapacityL ?? 0)])), [vehicles.data]);
  const defaultVehicle = assignments.data?.[0]?.vehicleId ?? vehicles.data?.[0]?.value;
  const initialValues: FormValues = useMemo(() => ({ date: nowISO(), vehicleId: defaultVehicle }), [defaultVehicle]);

  const submit = useCallback(async (v: FormValues) => {
    const vehicleId = String(v.vehicleId);
    const litres = Number(v.litres);
    const max = capacity[vehicleId];
    if (max && litres > max) {
      setError(t('validation.max', { value: max }));
      return;
    }
    setError(null);
    try {
      await add.mutateAsync({
        vehicleId, litres, rate: Number(v.rate), station: String(v.station), date: v.date ? String(v.date) : undefined, photo: v.photo as Photo,
      });
      hapticSuccess();
      toast.success(t('diesel.saved'));
      nav.goBack();
    } catch (e) {
      setError(t(e instanceof ApiError ? e.messageKey : 'error.unknown'));
    }
  }, [capacity, add, t, nav]);

  return {
    schema: schema.data, loading: schema.isLoading || vehicles.isLoading, loadError: schema.isError, retry: schema.refetch,
    initialValues, loadOptions, submit, submitting: add.isPending, error, canEnter, goBack: nav.goBack,
  };
}
