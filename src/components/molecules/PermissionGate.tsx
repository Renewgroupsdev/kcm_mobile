import React, { PropsWithChildren, ReactNode } from 'react';

export interface PermissionGateProps extends PropsWithChildren {
  /** Resolved by usePermission in Phase 4. */
  allowed: boolean;
  fallback?: ReactNode;
}

/** Renders children only when allowed. */
export function PermissionGate({ allowed, fallback = null, children }: PermissionGateProps) {
  return <>{allowed ? children : fallback}</>;
}
