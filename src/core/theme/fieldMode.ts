import { Role } from '@/domain/models';

/** Roles that work outdoors / with gloves: bigger text (x1.15) and extra-large buttons. */
export const FIELD_ROLES: readonly Role[] = ['OPERATOR', 'DRIVER', 'STOREKEEPER'];
export const FIELD_FONT_SCALE = 1.15;

/** Field mode applies when the active (or only) role is a field role. */
export function isFieldMode(roles: readonly Role[] | undefined, activeRole: Role | null): boolean {
  if (activeRole) {
    return FIELD_ROLES.includes(activeRole);
  }
  return !!roles && roles.length > 0 && roles.every(r => FIELD_ROLES.includes(r));
}
