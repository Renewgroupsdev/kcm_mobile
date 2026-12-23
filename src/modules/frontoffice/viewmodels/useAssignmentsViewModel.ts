import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';
import { navigateTo, SCREEN } from '@/core/navigation';
import { hapticSuccess } from '@/core/services/camera';
import { toast } from '@/core/ui/toastStore';
import { istDate } from '@/core/utils/date';
import { useAssignedJobs, useCancelAssignment } from '@/data/queries';
import { AssignedJob } from '@/domain/models';

/** frontoffice.assignments - jobs planned for a day, add a new one, take back one that has not started. */
export function useAssignmentsViewModel() {
  const { t } = useTranslation();
  const today = istDate();
  const [date, setDate] = useState(today);
  const [toCancel, setToCancel] = useState<AssignedJob | null>(null);
  const q = useAssignedJobs(date);
  const cancel = useCancelAssignment();

  const days = useMemo(() => Array.from({ length: 8 }, (_, i) => {
    const d = dayjs(today).add(i - 1, 'day');
    return { date: d.format('YYYY-MM-DD'), weekday: d.format('ddd'), num: d.format('D'), isToday: i === 1 };
  }), [today]);
  const jobs = q.data ?? [];
  const counts = { ASSIGNED: jobs.filter(j => j.status === 'ASSIGNED').length, STARTED: jobs.filter(j => j.status === 'STARTED').length, COMPLETED: jobs.filter(j => j.status === 'COMPLETED').length };

  const confirmCancel = useCallback(async () => {
    if (!toCancel) {
      return;
    }
    try {
      await cancel.mutateAsync(toCancel.id);
      hapticSuccess();
      toast.success(t('assign.cancelled'));
    } catch {
      toast.error(t('error.unknown'));
    }
    setToCancel(null);
  }, [toCancel, cancel, t]);

  return {
    date, setDate, days, jobs, counts, loading: q.isLoading, error: q.isError, refetch: q.refetch, refreshing: q.isRefetching,
    add: useCallback(() => navigateTo(SCREEN.workAssign, { date: date < today ? today : date }), [date, today]),
    edit: useCallback((job: AssignedJob) => navigateTo(SCREEN.workAssign, { job }), []),
    toCancel, askCancel: setToCancel, dismissCancel: useCallback(() => setToCancel(null), []), confirmCancel, cancelling: cancel.isPending,
  };
}
