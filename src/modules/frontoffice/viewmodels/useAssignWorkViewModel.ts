import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';
import { ApiError } from '@/core/api';
import { useAppNavigation } from '@/core/navigation';
import { hapticSuccess } from '@/core/services/camera';
import { toast } from '@/core/ui/toastStore';
import { istDate } from '@/core/utils/date';
import { useAssignOptions, useAssignWork, useUpdateAssignment } from '@/data/queries';
import { AssignedJob } from '@/domain/models';
import { PickItem } from '../components/PickerSheet';
import { TYPE_ICON } from '@/modules/accounts/components/VehicleParts';

export type Step = 'customer' | 'site' | 'vehicle' | 'person';
/** Time presets. The times are data; the labels come from `assign.time.<key>`. */
export const TIME_PRESETS = [
  { key: 'FULL', start: '09:00', end: '17:00' },
  { key: 'MORNING', start: '08:00', end: '13:00' },
  { key: 'AFTERNOON', start: '13:00', end: '18:00' },
] as const;
const DAYS_AHEAD = 6;

/** frontoffice.assign - plan a job: customer -> site -> vehicle -> operator / driver, then date and time. */
const hm = (iso: string): string => dayjs(iso).utcOffset(330).format('HH:mm');

export function useAssignWorkViewModel(initial: { date?: string; job?: AssignedJob } = {}) {
  const { t } = useTranslation();
  const nav = useAppNavigation();
  const today = istDate();
  const job = initial.job;
  const [date, setDate] = useState(job ? istDate(job.start) : initial.date && initial.date >= today ? initial.date : today);
  const [customerPick, setCustomerId] = useState('');
  const [siteId, setSiteId] = useState(job?.siteId ?? '');
  const [vehicleId, setVehicleId] = useState(job?.vehicleId ?? '');
  const [employeeId, setEmployeeId] = useState(job?.employeeId ?? '');
  const [time, setTime] = useState({ start: job ? hm(job.start) : TIME_PRESETS[0].start, end: job ? hm(job.end) : TIME_PRESETS[0].end });
  const [step, setStep] = useState<Step | null>(null);
  const [error, setError] = useState<string | null>(null);
  const opts = useAssignOptions(date, job?.id);
  const create = useAssignWork();
  const update = useUpdateAssignment();
  const o = opts.data;
  /** When editing, the customer is the one that owns the job's site. */
  const customerId = customerPick || o?.sites.find(x => x.id === siteId)?.customerId || '';

  const customer = o?.customers.find(c => c.id === customerId);
  const site = o?.sites.find(x => x.id === siteId);
  const vehicle = o?.vehicles.find(v => v.id === vehicleId);
  const person = o?.people.find(p => p.employeeId === employeeId);

  const days = useMemo(() => Array.from({ length: DAYS_AHEAD + 1 }, (_, i) => {
    const d = dayjs(today).add(i, 'day');
    return { date: d.format('YYYY-MM-DD'), label: i === 0 ? t('assign.today') : i === 1 ? t('assign.tomorrow') : d.format('ddd D') };
  }), [today, t]);

  const items = useMemo<Record<Step, PickItem[]>>(() => ({
    customer: (o?.customers ?? []).map(c => ({ id: c.id, title: c.name, icon: 'office-building' as const })),
    site: (o?.sites ?? []).filter(x => x.customerId === customerId).map(x => ({ id: x.id, title: x.name, subtitle: x.address, icon: 'map-marker' as const })),
    vehicle: (o?.vehicles ?? []).map(v => ({
      id: v.id, title: v.name, subtitle: [v.regNo, t(`vehicle.status.${v.status}`)].filter(Boolean).join(' · '), icon: TYPE_ICON[v.type] ?? 'truck',
      note: v.unavailable ? t('assign.inRepair') : v.busy ? t('assign.busy') : undefined, disabled: v.unavailable || v.busy,
    })),
    person: (o?.people ?? []).map(p => ({
      id: p.employeeId, title: p.name, subtitle: `${t(`role.${p.role}`)} · ${p.phone}`, icon: p.role === 'DRIVER' ? 'steering' as const : 'account-hard-hat' as const,
      note: p.onLeave ? t('attendance.onLeave') : p.jobs ? t('assign.jobsCount', { count: p.jobs }) : undefined, disabled: p.onLeave,
    })),
  }), [o, customerId, t]);

  const pick = useCallback((id: string) => {
    if (step === 'customer') {
      setCustomerId(id);
      setSiteId('');
    } else if (step === 'site') {
      setSiteId(id);
    } else if (step === 'vehicle') {
      setVehicleId(id);
    } else if (step === 'person') {
      setEmployeeId(id);
    }
    setStep(null);
  }, [step]);

  /** A new day may make the chosen vehicle busy or the person unavailable: drop them then. */
  const changeDate = useCallback((d: string) => {
    setDate(d);
    if (d !== (job ? istDate(job.start) : '')) {
      setVehicleId('');
      setEmployeeId('');
    }
  }, [job]);

  const preset = TIME_PRESETS.find(p => p.start === time.start && p.end === time.end)?.key;
  const setPreset = useCallback((k: (typeof TIME_PRESETS)[number]['key']) => {
    const p = TIME_PRESETS.find(x => x.key === k) ?? TIME_PRESETS[0];
    setTime({ start: p.start, end: p.end });
  }, []);

  const ready = !!(site && vehicle && person);
  const submit = useCallback(async () => {
    if (!ready) {
      return;
    }
    setError(null);
    try {
      const input = { date, siteId, vehicleId, employeeId, startTime: time.start, endTime: time.end };
      if (job) {
        await update.mutateAsync({ id: job.id, input });
      } else {
        await create.mutateAsync(input);
      }
      hapticSuccess();
      toast.success(t(job ? 'assign.updated' : 'assign.saved', { vehicle: vehicle?.name ?? '', person: person?.name ?? '' }));
      nav.goBack();
    } catch (e) {
      setError(e instanceof ApiError ? t(e.messageKey, (e.details ?? {}) as Record<string, string>) : t('error.unknown'));
    }
  }, [ready, create, update, job, date, siteId, vehicleId, employeeId, time, t, nav, vehicle, person]);

  return {
    date, days, changeDate, customer, site, vehicle, person, preset, setPreset, time, step, setStep, items, pick, ready, submit, saving: create.isPending || update.isPending, editing: !!job, error,
    loading: opts.isLoading, isError: opts.isError, retry: opts.refetch, goBack: nav.goBack, today,
  };
}
