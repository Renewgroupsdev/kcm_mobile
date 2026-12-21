import { useEffect, useMemo, useState } from 'react';
import { useAppNavigation } from '@/core/navigation';
import { distanceMeters, getCurrentPosition, openDirections } from '@/core/services/location';
import { istDate } from '@/core/utils/date';
import { useAssignments } from '@/data/queries';
import { AssignmentView } from '@/domain/models/views';
import { GeoPoint } from '@/domain/models';

/** Sites of MY assignments only, with distance from my current location. */
export function useSiteDirectionsViewModel(siteId?: string) {
  const nav = useAppNavigation();
  const q = useAssignments(istDate());
  const [me, setMe] = useState<GeoPoint | null>(null);
  useEffect(() => {
    getCurrentPosition().then(setMe);
  }, []);
  const sites = useMemo(() => {
    const m = new Map<string, NonNullable<AssignmentView['site']> & { customerName?: string }>();
    (q.data ?? []).forEach(a => a.site && m.set(a.site.id, { ...a.site, customerName: a.customerName }));
    return Array.from(m.values());
  }, [q.data]);
  const site = sites.find(s => s.id === siteId) ?? sites[0];
  const distanceKm = me && site ? Math.round((distanceMeters(me, site.center) / 1000) * 10) / 10 : null;
  return { site, sites, me, distanceKm, loading: q.isLoading, error: q.isError, retry: q.refetch, open: () => site && openDirections(site.center, site.name), goBack: nav.goBack };
}
