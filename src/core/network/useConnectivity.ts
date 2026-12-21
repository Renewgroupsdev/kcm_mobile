import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { flushOutbox, queryClient, useDevFlags, useOutboxStore } from '@/core/api';

/** Sends queued writes, then refreshes every screen if anything was sent. */
const syncNow = () => flushOutbox().then(n => (n > 0 ? queryClient.invalidateQueries() : undefined));

/**
 * Tracks connectivity (real network OR the Dev Menu "offline" switch) and flushes the outbox
 * when we come back online or the app returns to the foreground.
 * Mount once (see <ConnectivityBanner/>).
 */
export function useConnectivity(): { online: boolean; pending: number } {
  const [netOnline, setNetOnline] = useState(true);
  const simulatedOffline = useDevFlags(s => s.offline);
  const pending = useOutboxStore(s => s.items.length);
  const online = netOnline && !simulatedOffline;

  useEffect(() => NetInfo.addEventListener(s => setNetOnline(s.isConnected !== false)), []);
  useEffect(() => {
    if (online) {
      syncNow();
    }
  }, [online]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', st => {
      if (st === 'active' && online) {
        syncNow();
      }
    });
    return () => sub.remove();
  }, [online]);

  return { online, pending };
}
