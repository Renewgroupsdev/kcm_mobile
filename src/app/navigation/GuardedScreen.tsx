import React from 'react';
import { usePermission } from '@/core/permissions/usePermission';
import { ScreenDef } from '@/core/navigation';
import { NotAllowedScreen } from '@/modules/common/screens/NotAllowedScreen';

/** Wraps a registered screen: renders NotAllowed when the user lacks its permission (belt and braces with navigateTo). */
export function guarded(def: ScreenDef): React.ComponentType<Record<string, unknown>> {
  const Inner = def.component;
  function Guarded(props: Record<string, unknown>) {
    const ok = usePermission(def.permissions, def.permissionMode ?? 'any');
    return ok ? <Inner {...props} /> : <NotAllowedScreen />;
  }
  Guarded.displayName = `Guarded(${def.id})`;
  return Guarded;
}
