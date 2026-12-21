import { create } from 'zustand';
import { getSecure, removeSecure, setSecure } from '@/core/storage/secureStorage';
import { getItem, removeItem } from '@/core/storage/storage';
import { Role, User } from '@/domain/models';

const KEY = 'kcm.session.v1';

interface Persisted { userId: string; expiresAt: string; activeRole: Role | null }

interface SessionState {
  /** Logged-in user id (the mock "token"). */
  userId: string | null;
  user: User | null;
  /** ISO time after which the session is expired (12 h after login). */
  expiresAt: string | null;
  /** Role the user picked on the role picker (affects dashboard order only). */
  activeRole: Role | null;
  /** True once the persisted session has been read (startup). */
  loaded: boolean;
  /** Persist only when "remember me" is on; otherwise the session lives until app close. */
  setSession: (s: { user: User; expiresAt: string; remember?: boolean }) => Promise<void>;
  setUser: (user: User) => void;
  setActiveRole: (r: Role) => Promise<void>;
  clear: () => Promise<void>;
  /** Reads the persisted session (userId only; the user object comes from GET /me). */
  load: () => Promise<Persisted | null>;
}

/** Session state. Pure store: login/logout orchestration lives in authService. */
export const useSessionStore = create<SessionState>((set, get) => ({
  userId: null, user: null, expiresAt: null, activeRole: null, loaded: false,
  setSession: async ({ user, expiresAt, remember = true }) => {
    set({ userId: user.id, user, expiresAt, activeRole: user.roles.length === 1 ? user.roles[0] : null });
    if (remember) {
      await setSecure<Persisted>(KEY, { userId: user.id, expiresAt, activeRole: get().activeRole });
    } else {
      await removeSecure(KEY);
      await removeItem(KEY);
    }
  },
  setUser: user => set({ user }),
  setActiveRole: async r => {
    set({ activeRole: r });
    const { userId, expiresAt } = get();
    if (userId && expiresAt) {
      await setSecure<Persisted>(KEY, { userId, expiresAt, activeRole: r });
    }
  },
  clear: async () => {
    await removeSecure(KEY);
    await removeItem(KEY);
    set({ userId: null, user: null, expiresAt: null, activeRole: null });
  },
  load: async () => {
    // Session lives in the Keychain / Keystore. A session saved by an older build in AsyncStorage is moved over once.
    let p = await getSecure<Persisted>(KEY);
    if (!p) {
      const legacy = await getItem<Persisted>(KEY);
      if (legacy) {
        await setSecure<Persisted>(KEY, legacy);
        await removeItem(KEY);
        p = legacy;
      }
    }
    if (p && new Date(p.expiresAt).getTime() > Date.now()) {
      set({ userId: p.userId, expiresAt: p.expiresAt, activeRole: p.activeRole, loaded: true });
      return p;
    }
    if (p) {
      await removeSecure(KEY);
    }
    set({ loaded: true });
    return null;
  },
}));

/** Non-hook access for the API client. */
export const getSessionUserId = (): string | null => useSessionStore.getState().userId;
