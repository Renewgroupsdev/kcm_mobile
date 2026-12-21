import { ENV } from '@/config/env';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';
const order: Record<LogLevel, number> = { debug: 0, info: 1, warn: 2, error: 3 };

const enabled = (level: LogLevel): boolean =>
  ENV.APP_ENV !== 'production' && order[level] >= order[ENV.LOG_LEVEL];

/** Leveled logger. Silent in production. */
export const logger = {
  debug: (...a: unknown[]) => enabled('debug') && console.log('[debug]', ...a),
  info: (...a: unknown[]) => enabled('info') && console.info('[info]', ...a),
  warn: (...a: unknown[]) => enabled('warn') && console.warn('[warn]', ...a),
  error: (...a: unknown[]) => enabled('error') && console.error('[error]', ...a),
};
