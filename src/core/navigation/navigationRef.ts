import { createNavigationContainerRef } from '@react-navigation/native';
import { logger } from '@/core/utils/logger';
import { resolveNotification } from './notificationRouter';
import { SCREEN } from './screenIds';
import { registry } from './screenRegistry';
import { useSessionStore } from '@/core/session/sessionStore';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type RootParamList = Record<string, any>;
export const navigationRef = createNavigationContainerRef<RootParamList>();

let pending: { screenId: string; params?: object } | null = null;

/** Replays a navigateTo that arrived before the navigator was ready. */
export function flushPendingNavigation(): void {
  if (pending && navigationRef.isReady()) {
    const p = pending;
    pending = null;
    navigateTo(p.screenId, p.params);
  }
}

/**
 * Opens a screen by id from anywhere (also from deep links / notification taps).
 * Unknown or forbidden screens open NotAllowed instead. Screens never import each other: they call this.
 */
export function navigateTo(screenId: string, params?: object): void {
  if (!navigationRef.isReady()) {
    pending = { screenId, params }; // e.g. cold-start deep link: replayed by flushPendingNavigation()
    return;
  }
  const user = useSessionStore.getState().user;
  const target = registry.isAllowed(screenId, user) ? screenId : SCREEN.notAllowed;
  navigationRef.navigate(target, target === screenId ? params : { requested: screenId });
}

/** Notification tap -> screen. */
export function openNotificationTarget(type: string, entityId?: string): void {
  const r = resolveNotification(type, entityId);
  navigateTo(r.screenId, r.params);
}

/** kcm://accounts.approvals?id=fr-37  ->  navigateTo('accounts.approvals', { id: 'fr-37' }). */
export function handleDeepLink(url: string | null | undefined): void {
  const m = url?.match(/^kcm:\/\/([^?#]+)(?:\?([^#]*))?/);
  if (!m) {
    return;
  }
  const params = m[2] ? Object.fromEntries(new URLSearchParams(m[2]).entries()) : undefined;
  const def = registry.get(m[1]);
  if (def?.params && params) {
    const parsed = def.params.safeParse(params);
    if (!parsed.success) {
      logger.warn('deep link params invalid', url);
      navigateTo(SCREEN.notAllowed, { requested: m[1] });
      return;
    }
  }
  navigateTo(m[1], params);
}
