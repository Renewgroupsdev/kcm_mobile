import { useCallback, useEffect, useMemo, useState } from 'react';
import { navigateTo, SCREEN } from '@/core/navigation';
import { scheduleLocal } from '@/core/services/notifications';
import { nowISO } from '@/core/utils/date';
import { useAppConfigQuery, useMovements } from '@/data/queries';
import { MovementView } from '@/domain/models/views';
import { ewayHoursLeft } from '@/domain/rules';

export type MovementSegment = 'AWAITING' | 'TRANSIT' | 'ARRIVED' | 'ALL';
const SEGMENTS: MovementSegment[] = ['AWAITING', 'TRANSIT', 'ARRIVED', 'ALL'];
const MATCH: Record<MovementSegment, (m: MovementView) => boolean> = {
  AWAITING: m => m.status === 'AWAITING_APPROVAL', TRANSIT: m => m.status === 'IN_TRANSIT', ARRIVED: m => m.status === 'ARRIVED', ALL: () => true,
};

/** Movement list + local e-way expiry reminders (N hours before the validity ends). */
export function useMovementListViewModel() {
  const q = useMovements();
  const cfg = useAppConfigQuery();
  const [segment, setSegment] = useState<MovementSegment>('ALL');
  const all = useMemo(() => q.data ?? [], [q.data]);
  const items = useMemo(() => all.filter(MATCH[segment]), [all, segment]);
  const counts = useMemo(() => Object.fromEntries(SEGMENTS.map(s => [s, all.filter(MATCH[s]).length])) as Record<MovementSegment, number>, [all]);
  const lead = cfg.data?.ewayReminderHours ?? 6;

  useEffect(() => {
    const now = nowISO();
    all.filter(m => m.ewayValidUntil && m.status === 'IN_TRANSIT').forEach(m => {
      const at = new Date(Date.parse(m.ewayValidUntil as string) - lead * 3_600_000);
      if (at.getTime() > Date.parse(now)) {
        scheduleLocal({ id: `kcm-eway-${m.id}`, title: 'E-way bill expiring', body: `${m.vehicleName} · ${m.ewayBillNo ?? ''}`, at, data: { type: 'MOVEMENT', entityId: m.id } }).catch(() => undefined);
      }
    });
  }, [all, lead]);

  return {
    items, segment, setSegment, segments: SEGMENTS, counts, loading: q.isLoading, error: q.isError, refreshing: q.isRefetching, refetch: q.refetch,
    expiringSoon: useCallback((m: MovementView) => !!m.ewayValidUntil && m.status !== 'ARRIVED' && ewayHoursLeft(m.ewayValidUntil, nowISO()) < lead, [lead]),
    open: useCallback((id: string) => navigateTo(SCREEN.movementDetail, { id }), []),
  };
}
