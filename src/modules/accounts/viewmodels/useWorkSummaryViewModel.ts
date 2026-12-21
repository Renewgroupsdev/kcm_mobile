import { useMemo, useState } from 'react';
import { useAppNavigation } from '@/core/navigation';
import { useOutboxStore } from '@/core/api';
import { diffHours } from '@/core/utils/date';
import { useAssignment } from '@/data/queries';
import { calcOvertimeHours } from '@/domain/rules';
import { overlayPending } from './workState';

/** Work summary: photos, times, hours (allocated / actual / overtime) and the day's engine hours. */
export function useWorkSummaryViewModel(id: string) {
  const nav = useAppNavigation();
  const q = useAssignment(id);
  const outbox = useOutboxStore(s => s.items);
  const [viewer, setViewer] = useState<string | undefined>();
  const a = useMemo(() => (q.data ? overlayPending([q.data], outbox)[0] : undefined), [q.data, outbox]);
  const log = a?.log ?? null;
  const allocated = a ? diffHours(a.allocatedStart, a.allocatedEnd) : 0;
  const actual = log?.actualHours ?? (log?.endTime ? diffHours(log.startTime, log.endTime) : 0);
  const overtime = log?.overtimeHours ?? calcOvertimeHours(actual, allocated);
  return {
    a, log, allocated, actual, overtime, engineHours: q.data?.engineHours ?? null,
    viewer, openViewer: setViewer, closeViewer: () => setViewer(undefined),
    loading: q.isLoading, error: q.isError, refetch: q.refetch, goBack: nav.goBack,
  };
}
