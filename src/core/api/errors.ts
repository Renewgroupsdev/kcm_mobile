export type ApiErrorCode =
  | 'VALIDATION' | 'NOT_FOUND' | 'FORBIDDEN' | 'UNAUTHORIZED' | 'CONFLICT' | 'INSUFFICIENT_STOCK' | 'NETWORK' | 'UNKNOWN';

const STATUS: Record<ApiErrorCode, number> = {
  VALIDATION: 422, NOT_FOUND: 404, FORBIDDEN: 403, UNAUTHORIZED: 401, CONFLICT: 409, INSUFFICIENT_STOCK: 409, NETWORK: 0, UNKNOWN: 500,
};

/** Error thrown by every adapter. `messageKey` is an i18n key. */
export class ApiError extends Error {
  readonly status: number;
  constructor(readonly code: ApiErrorCode, readonly messageKey: string, readonly details?: unknown, status?: number) {
    super(`${code}: ${messageKey}`);
    this.name = 'ApiError';
    this.status = status ?? STATUS[code];
  }
}

export const isApiError = (e: unknown): e is ApiError => e instanceof ApiError;
export const isNetworkError = (e: unknown): boolean => isApiError(e) && e.code === 'NETWORK';

export const errors = {
  validation: (key: string, details?: unknown) => new ApiError('VALIDATION', key, details),
  notFound: (what = 'record') => new ApiError('NOT_FOUND', 'error.notFound', { what }),
  forbidden: (key = 'error.forbidden') => new ApiError('FORBIDDEN', key),
  unauthorized: (key = 'error.unauthorized') => new ApiError('UNAUTHORIZED', key),
  conflict: (key: string, details?: unknown) => new ApiError('CONFLICT', key, details),
  insufficientStock: (details: { available: number; requested: number }) => new ApiError('INSUFFICIENT_STOCK', 'error.insufficientStock', details),
  network: () => new ApiError('NETWORK', 'error.network'),
};
