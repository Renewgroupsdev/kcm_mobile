import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutboxStore } from '@/core/api';
import { navigateTo, SCREEN } from '@/core/navigation';
import { callNumber } from '@/core/services/phone';
import { openDirections } from '@/core/services/location';
import { daysAgoIST, istDate } from '@/core/utils/date';
import { useAssignments } from '@/data/queries';
import { WorkCard, overlayPending } from './workState';

/** The 8 selectable days: today and the 7 before it. Future days do not exist. */
export const dateStrip = (): string[] => Array.from({ length: 8 }, (_, i) => daysAgoIST(7 - i));

/** "My Work": date strip + assignment cards. */
export function useWorkListViewModel() {
  const today = istDate();
  const [selectedDate, selectDate] = useState(today);
  const q = useAssignments(selectedDate);
  const outbox = useOutboxStore(s => s.items);
  const [now, setNow] = useState(Date.now());

  // live elapsed timer (every 30 s is enough for hh:mm)
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  const assignments: WorkCard[] = useMemo(() => overlayPending(q.data ?? [], outbox), [q.data, outbox]);

  const startWork = useCallback((a: WorkCard) => navigateTo(SCREEN.workCapture, { assignmentId: a.id, mode: 'START' }), []);
  const endWork = useCallback((a: WorkCard) => navigateTo(SCREEN.workCapture, { assignmentId: a.id, mode: 'END' }), []);
  const openSummary = useCallback((a: WorkCard) => navigateTo(SCREEN.workSummary, { id: a.id }), []);
  const openSiteDirections = useCallback((a: WorkCard) => {
    if (a.site) {
      openDirections(a.site.center, a.site.name);
    }
  }, []);
  const callInCharge = useCallback((a: WorkCard) => (a.inCharge ? callNumber(a.inCharge.phone) : undefined), []);

  return {
    today, selectedDate, selectDate, dates: dateStrip(), isToday: selectedDate === today, now,
    assignments, loading: q.isLoading, error: q.isError, refreshing: q.isRefetching, refresh: q.refetch,
    startWork, endWork, openSummary, openSiteDirections, callInCharge,
  };
}
