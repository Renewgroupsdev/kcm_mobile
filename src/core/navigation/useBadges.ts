import { useQuery } from '@tanstack/react-query';
import { P } from '@/core/permissions/permissions';
import { hasPermission } from '@/core/permissions/usePermission';
import { useSessionStore } from '@/core/session/sessionStore';
import { repositories as r } from '@/data/repositories';
import { transferBadge } from '@/domain/rules';
import { BadgeSource } from './screenIds';

export type Badges = Record<BadgeSource, number>;
const ZERO: Badges = { approvalsPending: 0, callListCount: 0, alertsOpen: 0, transfersToReceive: 0, unreadNotifications: 0 };

/**
 * Tab / menu badge counts, polled every 60 s. A count is only requested when the user holds the
 * permission for it (no 403 noise).
 */
export function useBadges(): Badges {
  const user = useSessionStore(s => s.user);
  const q = useQuery({
    queryKey: ['badges', user?.id],
    enabled: !!user,
    refetchInterval: 60_000,
    queryFn: async (): Promise<Badges> => {
      const can = (p: string | string[]) => hasPermission(user, p);
      const inScope = (id: string) => user?.scope.storeIds === '*' || !!user?.scope.storeIds.includes(id);
      const [approvals, calls, alerts, transfers, notes] = await Promise.all([
        can([P.FUND_VIEW, P.MOVEMENT_APPROVE, P.PURCHASE_APPROVE, P.TRANSFER_APPROVE]) ? r.fund.approvals('PENDING') : [],
        can(P.CALL_VIEW) ? r.billing.callList() : [],
        can([P.ALERT_VIEW, P.ALERT_REASON]) ? r.tracking.alerts('OPEN') : [],
        can(P.TRANSFER_RECEIVE) ? r.transfer.list() : [],
        can(P.NOTIFICATIONS) ? r.notification.list() : [],
      ]);
      return {
        approvalsPending: approvals.length,
        callListCount: calls.length,
        alertsOpen: alerts.length,
        transfersToReceive: transferBadge(transfers.map(t => ({ status: t.status, fromMine: inScope(t.fromStoreId), toMine: inScope(t.toStoreId) }))),
        unreadNotifications: notes.filter(n => !n.read).length,
      };
    },
  });
  return q.data ?? ZERO;
}
