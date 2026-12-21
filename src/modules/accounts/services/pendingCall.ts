import { useEffect } from 'react';
import { AppState } from 'react-native';
import { create } from 'zustand';
import { navigateTo, SCREEN } from '@/core/navigation';
import { callNumber } from '@/core/services/phone';

/** Returning to the app later than this after dialling no longer opens the log sheet. */
export const PENDING_CALL_MAX_MS = 10 * 60_000;

interface PendingCallState { pending: { customerId: string; at: number } | null; set: (customerId: string | null) => void }
export const usePendingCallStore = create<PendingCallState>(set => ({
  pending: null,
  set: customerId => set({ pending: customerId ? { customerId, at: Date.now() } : null }),
}));

/** Dials the customer and remembers it, so the log-call sheet opens when the app is foregrounded again. */
export async function dialCustomer(customerId: string, phone: string): Promise<void> {
  usePendingCallStore.getState().set(customerId);
  await callNumber(phone);
}

/** Returns the customer to log for, if the user came back within PENDING_CALL_MAX_MS (and clears it). */
export function takePendingCall(now = Date.now()): string | null {
  const { pending, set } = usePendingCallStore.getState();
  if (!pending) {
    return null;
  }
  set(null);
  return now - pending.at <= PENDING_CALL_MAX_MS ? pending.customerId : null;
}

/** Mount once (call list / customer screens): on foreground, opens the Log Call sheet for a just-made call. */
export function usePendingCallPrompt(): void {
  useEffect(() => {
    const sub = AppState.addEventListener('change', s => {
      if (s === 'active') {
        const id = takePendingCall();
        if (id) {
          navigateTo(SCREEN.callLog, { customerId: id });
        }
      }
    });
    return () => sub.remove();
  }, []);
}
