import { useCallback, useMemo, useState } from 'react';
import { useIsFocused } from '@react-navigation/native';
import { navigateTo, SCREEN } from '@/core/navigation';
import { callNumber } from '@/core/services/phone';
import { nowISO } from '@/core/utils/date';
import { useAppConfigQuery, useFleet, useMapLayers } from '@/data/queries';
import { FleetItem } from '@/domain/models/views';
import { MapStatus, minutesSince } from '@/domain/rules';

export type FleetFilter = 'ALL' | MapStatus | `site:${string}`;
export const STATUS_CHIPS: MapStatus[] = ['MOVING', 'STOPPED', 'ALERT', 'NO_SIGNAL'];

/** tracking.fleet - map / list of vehicles with search + status / site chips (counts), auto refresh only while focused. */
export function useFleetViewModel() {
  const focused = useIsFocused();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FleetFilter>('ALL');
  const [mode, setMode] = useState<'MAP' | 'LIST'>('MAP');
  const [selectedId, setSelectedId] = useState<string | undefined>();
  const fleet = useFleet({ search: search.trim() || undefined }, focused);
  const layers = useMapLayers();
  const cfg = useAppConfigQuery();
  const noSignalMin = cfg.data?.tracking.noSignalMinutes ?? 30;

  const all = useMemo(() => fleet.data ?? [], [fleet.data]);
  const counts = useMemo(() => {
    const c: Record<string, number> = { ALL: all.length };
    STATUS_CHIPS.forEach(s => { c[s] = all.filter(v => v.mapStatus === s).length; });
    (layers.data?.sites ?? []).forEach(s => { c[`site:${s.id}`] = all.filter(v => v.siteId === s.id).length; });
    return c;
  }, [all, layers.data]);
  const vehicles = useMemo(() => all.filter(v => filter === 'ALL' || (filter.startsWith('site:') ? v.siteId === filter.slice(5) : v.mapStatus === filter)), [all, filter]);
  const selected = vehicles.find(v => v.vehicleId === selectedId);
  const now = nowISO();
  const ago = useCallback((v: FleetItem) => {
    const m = minutesSince(v.lastReadingAt, now);
    return { minutes: m, stale: m !== null && m > noSignalMin };
  }, [now, noSignalMin]);

  return {
    search, setSearch, filter, setFilter, mode, setMode, counts, sites: layers.data?.sites ?? [], layers: layers.data, vehicles, selected, select: setSelectedId, ago,
    loading: fleet.isLoading, error: fleet.isError, refreshing: fleet.isRefetching, refetch: fleet.refetch,
    openLive: useCallback((id: string) => navigateTo(SCREEN.vehicleLive, { id }), []),
    call: useCallback((phone?: string) => (phone ? callNumber(phone) : Promise.resolve()), []),
  };
}
