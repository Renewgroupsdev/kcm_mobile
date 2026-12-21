import { create } from 'zustand';
import { getItem, setItem } from '@/core/storage/storage';
import { ThemeMode } from './theme';

const KEY = 'kcm.theme.mode.v1';

interface ThemePrefState {
  mode: ThemeMode;
  load: () => Promise<void>;
  setMode: (m: ThemeMode) => Promise<void>;
}

/** User's light/dark choice (Profile). Light is the default (outdoor readability). */
export const useThemePreference = create<ThemePrefState>(set => ({
  mode: 'light',
  load: async () => {
    const m = await getItem<ThemeMode>(KEY);
    if (m === 'dark' || m === 'light') {
      set({ mode: m });
    }
  },
  setMode: async m => {
    set({ mode: m });
    await setItem(KEY, m);
  },
}));
