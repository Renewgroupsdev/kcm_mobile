import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { mapOption } from '@/data/mappers';
import { repositories as r } from '@/data/repositories';
import { qk } from './queryKeys';
import { useApiMutation } from './useApiMutation';

export const useMe = (enabled = true) => useQuery({ queryKey: qk.me, queryFn: () => r.auth.me(), enabled });
export const useAppConfigQuery = (enabled = true) => useQuery({ queryKey: qk.config, queryFn: () => r.config.getConfig(), staleTime: 5 * 60_000, enabled });
export const useNavigationQuery = (enabled = true) => useQuery({ queryKey: qk.navigation, queryFn: () => r.config.getNavigation(), enabled });
export const useWidgets = () => useQuery({ queryKey: qk.widgets, queryFn: () => r.config.getWidgets() });
export const useFormSchema = (id: string) => useQuery({ queryKey: qk.form(id), queryFn: () => r.config.getForm(id), staleTime: 10 * 60_000 });
export const useMaster = (typeWithQuery: string) => useQuery({ queryKey: qk.master(typeWithQuery), queryFn: () => r.config.getMaster(typeWithQuery), staleTime: 5 * 60_000 });

export const useLogin = () => useApiMutation((v: { phone: string; password: string }) => r.auth.login(v.phone, v.password));
export const useLogout = () => useApiMutation(() => r.auth.logout());

export const useNotifications = () => useQuery({ queryKey: qk.notifications, queryFn: () => r.notification.list() });
export const useMarkAllNotificationsRead = () => useApiMutation(() => r.notification.markAllRead(), [qk.notifications, ['badges']]);
export const useDeleteNotification = () => useApiMutation((id: string) => r.notification.remove(id), [qk.notifications, ['badges']]);
export const useMarkNotificationRead = () => useApiMutation((id: string) => r.notification.markRead(id), [qk.notifications, ['badges']]);

/** DynamicForm option loader: `optionsSource` (e.g. 'vehicles?scope=mine') -> cached master list -> { value, label }. */
export function useOptionsLoader() {
  const qc = useQueryClient();
  const { t } = useTranslation();
  return useCallback(
    async (source: string) => {
      const list = await qc.fetchQuery({ queryKey: qk.master(source), queryFn: () => r.config.getMaster(source), staleTime: 5 * 60_000 });
      return list.map(o => mapOption(o, t));
    },
    [qc, t],
  );
}

/** Raw master list (keeps option meta such as tank capacity). */
export const useMasterRaw = (typeWithQuery: string) => useMaster(typeWithQuery);
