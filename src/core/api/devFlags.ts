import { create } from 'zustand';
import { ENV } from '@/config/env';

interface DevFlags {
  mockErrorRate: number;
  offline: boolean;
  setErrorRate: (r: number) => void;
  setOffline: (v: boolean) => void;
}

/** Runtime switches used by the Dev Menu (error rate, offline simulation). */
export const useDevFlags = create<DevFlags>(set => ({
  mockErrorRate: ENV.MOCK_ERROR_RATE,
  offline: false,
  setErrorRate: mockErrorRate => set({ mockErrorRate }),
  setOffline: offline => set({ offline }),
}));
