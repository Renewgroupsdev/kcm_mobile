import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useBadges } from '@/core/navigation';
import { useNavConfig } from '@/core/navigation/NavConfigContext';
import { useSessionStore } from '@/core/session/sessionStore';
import { repositories as r } from '@/data/repositories';
import { qk } from '@/data/queries';

/** Home dashboard: widgets from GET /dashboard/widgets (activeRole's widgets first), quick actions, unread count. */
export function useHomeViewModel() {
  const user = useSessionStore(s => s.user);
  const activeRole = useSessionStore(s => s.activeRole);
  const { quickActions } = useNavConfig();
  const badges = useBadges();
  const q = useQuery({ queryKey: [...qk.widgets, user?.id], queryFn: () => r.config.getWidgets(), enabled: !!user });
  const widgets = useMemo(() => {
    const list = q.data ?? [];
    if (!activeRole) {
      return list;
    }
    // stable: widgets made for the chosen role first
    return [...list.filter(w => w.roles?.includes(activeRole)), ...list.filter(w => !w.roles?.includes(activeRole))];
  }, [q.data, activeRole]);
  return { user, widgets, quickActions, unread: badges.unreadNotifications, loading: q.isLoading, error: q.isError, refetch: q.refetch, refreshing: q.isRefetching };
}
