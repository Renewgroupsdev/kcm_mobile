import React, { PropsWithChildren, ReactNode } from 'react';
import { usePermission } from '@/core/permissions/usePermission';

export interface PermissionGateProps extends PropsWithChildren {
  /** Permission(s) to check against the logged-in user. */
  permission?: string | string[];
  mode?: 'any' | 'all';
  /** Explicit override (gallery demos). Ignored when `permission` is given. */
  allowed?: boolean;
  fallback?: ReactNode;
}

/** Renders children only when allowed (by permission, or the explicit `allowed` flag). */
export function PermissionGate({ permission, mode = 'any', allowed = true, fallback = null, children }: PermissionGateProps) {
  const has = usePermission(permission, mode);
  const ok = permission != null ? has : allowed;
  return <>{ok ? children : fallback}</>;
}
