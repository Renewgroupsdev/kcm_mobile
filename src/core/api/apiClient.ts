import { ENV } from '@/config/env';
import { getSessionUserId } from '@/core/session/sessionStore';
import { toast } from '@/core/ui/toastStore';
import { i18n } from '@/core/i18n';
import { ApiError } from './errors';
import { HttpAdapter } from './adapters/HttpAdapter';
import { MockAdapter } from './adapters/MockAdapter';
import { ApiAdapter, HttpMethod, Query } from './types';

let adapter: ApiAdapter | null = null;

/** Active adapter: ENV.USE_MOCK_API ? MockAdapter : HttpAdapter. Tests may inject their own. */
export function getAdapter(): ApiAdapter {
  if (!adapter) {
    adapter = ENV.USE_MOCK_API ? new MockAdapter() : new HttpAdapter();
  }
  return adapter;
}

export function setAdapter(a: ApiAdapter | null): void {
  adapter = a;
}

/** Session expiry hook: set by the session layer to avoid an import cycle. */
let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(fn: (() => void) | null): void {
  onUnauthorized = fn;
}

const call = async <T>(method: HttpMethod, path: string, query?: Query, body?: unknown): Promise<T> => {
  const userId = getSessionUserId();
  try {
    return await getAdapter().request<T>(method, path, { query, body, userId });
  } catch (e) {
    // 401 while logged in = expired session. (Login itself returns 401 for wrong credentials: userId is null then.)
    if (userId && e instanceof ApiError && e.code === 'UNAUTHORIZED') {
      toast.error(i18n.t('auth.sessionExpired'));
      onUnauthorized?.();
    }
    throw e;
  }
};

/** Typed REST client. Attaches the session user id. */
export const api = {
  get: <T>(path: string, query?: Query) => call<T>('GET', path, query),
  post: <T>(path: string, body?: unknown, query?: Query) => call<T>('POST', path, query, body),
  put: <T>(path: string, body?: unknown) => call<T>('PUT', path, undefined, body),
  patch: <T>(path: string, body?: unknown) => call<T>('PATCH', path, undefined, body),
  delete: <T>(path: string) => call<T>('DELETE', path),
};
