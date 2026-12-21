import { ENV } from '@/config/env';
import { MockDatabase, mockDb } from '@/data/mock/db';
import { allRoutes, Ctx, Route } from '@/data/mock/handlers';
import { ApiError, errors, isApiError } from '../errors';
import { useDevFlags } from '../devFlags';
import { ApiAdapter, HttpMethod, Query, RequestOptions } from '../types';

export interface MockAdapterOptions {
  db?: MockDatabase;
  /** [min, max] ms. [0, 0] disables the delay (tests). */
  latencyMs?: [number, number];
  /** Ignore dev flags / random errors (tests). */
  deterministic?: boolean;
}

interface Compiled { route: Route; re: RegExp; keys: string[] }

const compile = (r: Route): Compiled => {
  const keys: string[] = [];
  const re = new RegExp(`^${r.path.replace(/:([A-Za-z]+)/g, (_, k: string) => (keys.push(k), '([^/]+)'))}$`);
  return { route: r, re, keys };
};

function parseQuery(path: string): { clean: string; query: Query } {
  const [clean, qs] = path.split('?');
  const query: Query = {};
  qs?.split('&').filter(Boolean).forEach(p => {
    const [k, v = ''] = p.split('=');
    query[decodeURIComponent(k)] = decodeURIComponent(v);
  });
  return { clean, query };
}

const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms));

/**
 * In-app "server": matches method + path, enforces login, permissions and scope (like a real backend,
 * so UI bugs cannot leak data), adds latency and optional random / offline errors.
 */
export class MockAdapter implements ApiAdapter {
  private routes = allRoutes.map(compile);
  private db: MockDatabase;
  private latency: [number, number];
  private deterministic: boolean;

  constructor(opts: MockAdapterOptions = {}) {
    this.db = opts.db ?? mockDb;
    this.latency = opts.latencyMs ?? ENV.MOCK_LATENCY_MS;
    this.deterministic = !!opts.deterministic;
  }

  async request<T>(method: HttpMethod, path: string, opts: RequestOptions = {}): Promise<T> {
    if (!this.deterministic) {
      const flags = useDevFlags.getState();
      if (flags.offline) {
        throw errors.network();
      }
      const [a, b] = this.latency;
      if (b > 0) {
        await sleep(a + Math.random() * (b - a));
      }
      if (flags.mockErrorRate > 0 && Math.random() < flags.mockErrorRate) {
        throw errors.network();
      }
    }
    try {
      return await this.dispatch<T>(method, path, opts);
    } catch (e) {
      throw isApiError(e) ? e : new ApiError('UNKNOWN', 'error.unknown', e instanceof Error ? e.message : e);
    }
  }

  private async dispatch<T>(method: HttpMethod, rawPath: string, opts: RequestOptions): Promise<T> {
    const { clean, query: pq } = parseQuery(rawPath);
    for (const c of this.routes) {
      const m = c.route.method === method ? c.re.exec(clean) : null;
      if (!m) {
        continue;
      }
      const user = opts.userId ? this.db.collection('users').get(opts.userId) ?? null : null;
      if (!c.route.public && !user) {
        throw errors.unauthorized();
      }
      if (c.route.permissions && (!user || !c.route.permissions.some(p => user.permissions.includes(p)))) {
        throw errors.forbidden();
      }
      const ctx: Ctx = {
        db: this.db, user, params: Object.fromEntries(c.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])])), query: { ...pq, ...opts.query },
        body: (opts.body ?? {}) as Record<string, unknown>,
        me: () => {
          if (!user) {
            throw errors.unauthorized();
          }
          return user;
        },
      };
      const result = await c.route.handler(ctx);
      // Round-trip through JSON so callers never share object references with the db.
      return (result === undefined ? undefined : JSON.parse(JSON.stringify(result))) as T;
    }
    throw errors.notFound(`${method} ${clean}`);
  }
}
