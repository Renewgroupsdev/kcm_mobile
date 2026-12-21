import { create } from 'zustand';
import { getItem, setItem } from '@/core/storage/storage';
import { uuid } from '@/core/utils/id';
import { nowISO } from '@/core/utils/date';
import { logger } from '@/core/utils/logger';
import { api } from './apiClient';
import { isNetworkError } from './errors';
import { HttpMethod } from './types';

const KEY = 'kcm.outbox.v1';

export interface OutboxItem { id: string; method: HttpMethod; path: string; body?: unknown; createdAt: string; attempts: number }

interface OutboxState { items: OutboxItem[]; loaded: boolean }
export const useOutboxStore = create<OutboxState>(() => ({ items: [], loaded: false }));

const persist = (items: OutboxItem[]) => setItem(KEY, items);

/** Loads the persisted queue (call once at startup). */
export async function loadOutbox(): Promise<void> {
  const items = (await getItem<OutboxItem[]>(KEY)) ?? [];
  useOutboxStore.setState({ items, loaded: true });
}

/** Queues a failed write for later. */
export async function enqueue(method: HttpMethod, path: string, body?: unknown): Promise<OutboxItem> {
  const item: OutboxItem = { id: uuid(), method, path, body, createdAt: nowISO(), attempts: 0 };
  const items = [...useOutboxStore.getState().items, item];
  useOutboxStore.setState({ items });
  await persist(items);
  return item;
}

let flushing = false;

/**
 * Replays queued writes in order. Stops at the first NETWORK failure (still offline).
 * Items rejected by the server (validation, conflict...) are dropped so they cannot block the queue.
 * @returns number of items sent
 */
export async function flushOutbox(): Promise<number> {
  if (flushing) {
    return 0;
  }
  flushing = true;
  let sent = 0;
  try {
    for (const item of [...useOutboxStore.getState().items]) {
      try {
        await api[item.method === 'POST' ? 'post' : item.method === 'PUT' ? 'put' : item.method === 'PATCH' ? 'patch' : 'delete'](item.path, item.body as never);
        sent++;
      } catch (e) {
        if (isNetworkError(e)) {
          break;
        }
        logger.warn('outbox item dropped', item.path, e);
      }
      const items = useOutboxStore.getState().items.filter(i => i.id !== item.id);
      useOutboxStore.setState({ items });
      await persist(items);
    }
  } finally {
    flushing = false;
  }
  return sent;
}

/**
 * Write helper: runs the request; on NETWORK error stores it in the outbox and reports `queued`.
 * @example const r = await writeWithOutbox('POST', EP.expenses, body);
 */
export async function writeWithOutbox<T>(method: 'POST' | 'PUT' | 'PATCH', path: string, body?: unknown): Promise<{ queued: false; data: T } | { queued: true }> {
  try {
    const data = await (method === 'POST' ? api.post<T>(path, body) : method === 'PUT' ? api.put<T>(path, body) : api.patch<T>(path, body));
    return { queued: false, data };
  } catch (e) {
    if (isNetworkError(e)) {
      await enqueue(method, path, body);
      return { queued: true };
    }
    throw e;
  }
}
