import { TFunction } from 'i18next';
import { ApiError } from '@/core/api';
import { useSessionStore } from '@/core/session';

export const errText = (e: unknown, t: TFunction): string => (e instanceof ApiError ? t(e.messageKey, (e.details ?? {}) as Record<string, string>) : t('error.unknown'));

/** The store a request is raised for: the user's own first store, or the main store for users with all-store scope. */
export function useMyStoresForPr(): string | undefined {
  const scope = useSessionStore(s => s.user?.scope.storeIds);
  return scope === '*' || !scope ? 'st-main' : scope[0];
}
