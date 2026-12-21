import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { openNotificationTarget, routeFor } from '@/core/navigation';
import { toast } from '@/core/ui/toastStore';
import { useDeleteNotification, useMarkAllNotificationsRead, useMarkNotificationRead, useNotifications } from '@/data/queries';
import { NotificationView } from '@/domain/models/views';

/** In-app notification centre: unread state, mark all read, swipe to delete, tap -> deep link via the NotificationRouter config. */
export function useNotificationsViewModel() {
  const { t } = useTranslation();
  const q = useNotifications();
  const mark = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();
  const del = useDeleteNotification();
  const items = useMemo(() => (q.data ?? []).map(n => ({ ...n, icon: routeFor(n.type).icon })), [q.data]);
  const unread = items.filter(n => !n.read).length;
  /** Marks read, then deep-links to the entity screen. */
  const open = useCallback((n: NotificationView) => {
    if (!n.read) {
      mark.mutate(n.id);
    }
    openNotificationTarget(n.type, n.entityId);
  }, [mark]);
  return {
    items, unread, loading: q.isLoading, error: q.isError, refetch: q.refetch, refreshing: q.isRefetching, open,
    markAllRead: useCallback(() => markAll.mutate(undefined, { onError: () => toast.error(t('error.unknown')) }), [markAll, t]),
    remove: useCallback((id: string) => del.mutate(id), [del]),
  };
}
