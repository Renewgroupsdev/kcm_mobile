import { errors } from '@/core/api/errors';
import { ID, Paged, User } from '@/domain/models';
import { Ctx } from './types';
import { MockDatabase } from '../db';
import { nowISO } from '@/core/utils/date';

export const todayISO = nowISO;
export const year = (): number => new Date().getFullYear();

/** True when '*' or the id is listed. */
export const inScope = (scope: '*' | ID[], id: string | undefined): boolean => scope === '*' || (!!id && scope.includes(id));

/** Page an array (page/pageSize from query; default everything). */
export function paginate<T>(items: T[], query: Ctx['query']): Paged<T> {
  const page = Math.max(1, Number(query.page ?? 1));
  const pageSize = Math.max(1, Number(query.pageSize ?? (items.length || 1)));
  return { items: items.slice((page - 1) * pageSize, page * pageSize), page, pageSize, total: items.length };
}

export const str = (v: unknown, key: string): string => {
  if (typeof v !== 'string' || !v.trim()) {
    throw errors.validation('validation.required', { field: key });
  }
  return v;
};
export const num = (v: unknown, key: string, min = 0): number => {
  if (typeof v !== 'number' || Number.isNaN(v) || v < min) {
    throw errors.validation('validation.number', { field: key });
  }
  return v;
};

/** Create AppNotification rows for the given users. */
export function notify(db: MockDatabase, userIds: string[], type: string, titleKey: string, bodyParams: Record<string, string | number>, entityType: string, entityId: string): void {
  const col = db.collection('notifications');
  Array.from(new Set(userIds)).forEach(userId =>
    col.insert({ userId, type, titleKey, bodyParams, entityType, entityId, createdAt: nowISO(), read: false }),
  );
}

/** Users that hold a role. */
export const usersWithRole = (db: MockDatabase, role: User['roles'][number]): string[] =>
  db.collection('users').where(u => u.roles.includes(role)).map(u => u.id);

/** Users that hold a permission. */
export const usersWithPermission = (db: MockDatabase, perm: string): string[] =>
  db.collection('users').where(u => u.permissions.includes(perm)).map(u => u.id);

/** A user sees a vehicle when it is in his vehicle scope AND (he is not site-scoped, the vehicle works at one of his sites, or it is listed for him explicitly). */
export function canSeeVehicle(u: User, v: { id: string; currentAssignment?: { siteId: string } }): boolean {
  if (!inScope(u.scope.vehicleIds, v.id)) {
    return false;
  }
  if (u.scope.siteIds === '*' || u.scope.vehicleIds !== '*') {
    return true;
  }
  return !!v.currentAssignment && u.scope.siteIds.includes(v.currentAssignment.siteId);
}
