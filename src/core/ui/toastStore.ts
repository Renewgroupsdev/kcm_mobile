import { create } from 'zustand';

export type ToastType = 'success' | 'error' | 'info';
export interface ToastItem { id: number; message: string; type: ToastType }

interface ToastState {
  current: ToastItem | null;
  show: (message: string, type?: ToastType) => void;
  hide: () => void;
}

let seq = 0;

/** Global toast state (zustand). Rendered by <ToastHost/>. */
export const useToastStore = create<ToastState>(set => ({
  current: null,
  show: (message, type = 'info') => set({ current: { id: ++seq, message, type } }),
  hide: () => set({ current: null }),
}));

/** Imperative helpers usable from ViewModels. Pass already-translated text. */
export const toast = {
  success: (m: string) => useToastStore.getState().show(m, 'success'),
  error: (m: string) => useToastStore.getState().show(m, 'error'),
  info: (m: string) => useToastStore.getState().show(m, 'info'),
};
