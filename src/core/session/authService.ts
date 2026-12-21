import { i18n } from '@/core/i18n';
import { setUnauthorizedHandler } from '@/core/api/apiClient';
import { queryClient } from '@/core/api/queryClient';
import { logger } from '@/core/utils/logger';
import { repositories } from '@/data/repositories';
import { useSessionStore } from './sessionStore';

const TWELVE_HOURS = 12 * 3600 * 1000;


/** Logs in with phone + password. @throws ApiError UNAUTHORIZED with messageKey auth.invalidCredentials */
export async function login(phone: string, password: string, remember = true): Promise<void> {
  const res = await repositories.auth.login(phone, password);
  await useSessionStore.getState().setSession({ user: res.user, expiresAt: res.expiresAt, remember });
  await i18n.changeLanguage(res.user.language);
}

/** Dev menu: log in as a demo user without a password (mock only). */
export async function switchUser(userId: string): Promise<void> {
  await useSessionStore.getState().setSession({ user: { id: userId } as never, expiresAt: new Date(Date.now() + TWELVE_HOURS).toISOString() });
  const user = await repositories.auth.me();
  await useSessionStore.getState().setSession({ user, expiresAt: new Date(Date.now() + TWELVE_HOURS).toISOString() });
  await queryClient.cancelQueries();
  queryClient.clear();
  await i18n.changeLanguage(user.language);
}

/** Startup: restores a non-expired session and refreshes the user (permissions) from GET /me. */
export async function restoreSession(): Promise<void> {
  const p = await useSessionStore.getState().load();
  if (!p) {
    return;
  }
  try {
    const user = await repositories.auth.me();
    useSessionStore.getState().setUser(user);
    await i18n.changeLanguage(user.language);
  } catch (e) {
    logger.warn('session restore failed', e);
    await useSessionStore.getState().clear();
  }
}

/** Clears the session and the query cache (mock DB is kept). */
export async function logout(): Promise<void> {
  try {
    await repositories.auth.logout();
  } catch (e) {
    logger.warn('logout call failed', e);
  }
  await useSessionStore.getState().clear();
  queryClient.clear();
}

// Expired session (401 while logged in) -> clear session; the root navigator then shows Login.
setUnauthorizedHandler(() => {
  useSessionStore.getState().clear();
  queryClient.clear();
});
