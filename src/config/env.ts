export type AppEnv = 'development' | 'staging' | 'production';

/**
 * Central environment config. Set USE_MOCK_API to false (and API_BASE_URL)
 * to switch from the mock adapter to the HTTP adapter.
 */
export const ENV = {
  APP_ENV: (__DEV__ ? 'development' : 'production') as AppEnv,
  USE_MOCK_API: true,
  /** Random latency range [min, max] in ms for the mock adapter. */
  MOCK_LATENCY_MS: [300, 800] as [number, number],
  /** 0..1 probability that a mock call fails (to test error states). */
  MOCK_ERROR_RATE: 0,
  API_BASE_URL: '',
  DEFAULT_LANGUAGE: 'en' as 'en' | 'ta' | 'hi' | 'bn',
  TIMEZONE: 'Asia/Kolkata',
  LOG_LEVEL: 'debug' as 'debug' | 'info' | 'warn' | 'error',
};
