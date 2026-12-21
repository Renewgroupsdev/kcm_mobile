import { MutationCache, QueryClient } from '@tanstack/react-query';
import { ApiError } from './errors';

/** App-wide react-query client (singleton so logout can clear the cache). Retry once, never on 4xx. */
/** Hook the reminder scheduler sets (kept as a callback so core/api does not import services). */
let afterMutation: (() => void) | null = null;
export const setAfterMutationHook = (fn: (() => void) | null): void => { afterMutation = fn; };

export const queryClient = new QueryClient({
  mutationCache: new MutationCache({ onSuccess: () => afterMutation?.() }),
  defaultOptions: {
    queries: { retry: (n, e) => n < 1 && !(e instanceof ApiError && e.status < 500 && e.status !== 0), staleTime: 30_000 },
  },
});
