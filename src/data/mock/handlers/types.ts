import { MockDatabase } from '../db';
import { User } from '@/domain/models';
import { Query } from '@/core/api/types';

export interface Ctx {
  db: MockDatabase;
  /** Authenticated user (null only for public routes). */
  user: User | null;
  params: Record<string, string>;
  query: Query;
  body: Record<string, unknown>;
  /** The authenticated user; throws UNAUTHORIZED if none. */
  me: () => User;
}

export interface Route {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  /** User needs AT LEAST ONE of these permissions (checked before the handler -> 403). */
  permissions?: string[];
  public?: boolean;
  handler: (ctx: Ctx) => unknown | Promise<unknown>;
}
