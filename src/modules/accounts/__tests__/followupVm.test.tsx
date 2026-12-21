import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient, setAdapter, useDevFlags, useOutboxStore } from '@/core/api';
import { MockAdapter } from '@/core/api/adapters/MockAdapter';
import { useSessionStore } from '@/core/session';
import { ENV } from '@/config/env';
import { MockDatabase } from '@/data/mock/db';
import { ID, seedDatabase } from '@/data/mock/seed';
import { useCallListViewModel } from '../viewmodels/useCallListViewModel';
import { useCallbacksViewModel } from '../viewmodels/useCallbacksViewModel';
import { useRemindersViewModel } from '../viewmodels/useRemindersViewModel';

jest.mock('@/core/navigation', () => ({
  ...jest.requireActual('@/core/navigation'), navigateTo: jest.fn(),
  useAppNavigation: () => ({ navigateTo: jest.fn(), goBack: jest.fn(), canGoBack: () => true }),
}));

const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;

beforeEach(async () => {
  const db = new MockDatabase();
  await db.init(seedDatabase);
  setAdapter(new MockAdapter({ db, latencyMs: [0, 0], deterministic: true }));
  useSessionStore.setState({ userId: ID.uAcc });
  useDevFlags.setState({ offline: false, mockErrorRate: 0 });
  useOutboxStore.setState({ items: [], loaded: true });
  queryClient.clear();
});
afterAll(() => { queryClient.clear(); setAdapter(null); ENV.USE_MOCK_API = true; });

describe('follow-up view models', () => {
  it('call list: summary, missed filter and search', async () => {
    const { result } = await renderHook(() => useCallListViewModel(), { wrapper });
    await waitFor(() => expect(result.current.items.length).toBeGreaterThan(0));
    expect(result.current.summary.customers).toBe(result.current.items.length);
    await act(async () => result.current.setFilter('MISSED'));
    expect(result.current.items.length).toBeGreaterThan(0);
    expect(result.current.items.every(i => i.promiseMissed)).toBe(true);
    await act(async () => { result.current.setFilter('ALL'); result.current.setSearch('zzzz-none'); });
    expect(result.current.items).toHaveLength(0);
  });
  it('call-backs are grouped', async () => {
    const { result } = await renderHook(() => useCallbacksViewModel(), { wrapper });
    await waitFor(() => expect(result.current.groups.length).toBeGreaterThan(0));
    expect(result.current.groups.map(g => g.group)).toContain('OVERDUE');
  });
  it('reminders: segments and calendar dots', async () => {
    const { result } = await renderHook(() => useRemindersViewModel(), { wrapper });
    await waitFor(() => expect(result.current.items.length).toBeGreaterThan(0));
    await act(async () => result.current.setSegment('DOC'));
    expect(result.current.items.every(r => r.kind === 'DOC' || r.kind === 'TAX')).toBe(true);
    expect(result.current.items.some(r => r.kind === 'TAX' && r.window)).toBe(true);
    await act(async () => result.current.toggleCalendar());
    await waitFor(() => expect(Object.keys(result.current.dots).length).toBeGreaterThan(0));
  });
});
