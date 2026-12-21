import React, { PropsWithChildren, ReactNode } from 'react';
import { useSessionStore } from '@/core/session/sessionStore';
import { User } from '@/domain/models';

export type PermissionMode = 'any' | 'all';

/** Pure check. No permission asked = allowed. */
export function hasPermission(user: Pick<User, 'permissions'> | null | undefined, p: string | string[] | undefined, mode: PermissionMode = 'any'): boolean {
  const list = p == null ? [] : Array.isArray(p) ? p : [p];
  if (list.length === 0) {
    return true;
  }
  if (!user) {
    return false;
  }
  return mode === 'all' ? list.every(x => user.permissions.includes(x)) : list.some(x => user.permissions.includes(x));
}

/** True when the logged-in user holds the permission(s). */
export function usePermission(p: string | string[] | undefined, mode: PermissionMode = 'any'): boolean {
  const user = useSessionStore(s => s.user);
  return hasPermission(user, p, mode);
}

export interface CanProps extends PropsWithChildren {
  permission: string | string[];
  mode?: PermissionMode;
  fallback?: ReactNode;
}

/** Renders children only when the user has the permission. */
export function Can({ permission, mode = 'any', fallback = null, children }: CanProps) {
  return <>{usePermission(permission, mode) ? children : fallback}</>;
}

/** Pure scope check: '*' means everything. */
export const inScope = (list: '*' | string[] | undefined, id: string | undefined): boolean => list === '*' || (!!id && !!list && list.includes(id));

/** Site / store / vehicle visibility for the logged-in user. */
export function useScope() {
  const scope = useSessionStore(s => s.user?.scope);
  return {
    canSeeSite: (id?: string) => inScope(scope?.siteIds, id),
    canSeeStore: (id?: string) => inScope(scope?.storeIds, id),
    canSeeVehicle: (id?: string) => inScope(scope?.vehicleIds, id),
  };
}
