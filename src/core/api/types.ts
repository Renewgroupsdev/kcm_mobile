export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
export type Query = Record<string, string | number | boolean | undefined>;

export interface RequestOptions { query?: Query; body?: unknown; userId?: string | null }

/** Contract every adapter (Mock now, Http later) implements. */
export interface ApiAdapter {
  request<T>(method: HttpMethod, path: string, opts?: RequestOptions): Promise<T>;
}
