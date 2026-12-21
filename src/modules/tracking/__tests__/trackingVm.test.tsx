import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient, setAdapter, useDevFlags, useOutboxStore } from '@/core/api';
import { MockAdapter } from '@/core/api/adapters/MockAdapter';
import { useSessionStore } from '@/core/session';
import { ENV } from '@/config/env';
import { MockDatabase } from '@/data/mock/db';
import { ID, seedDatabase } from '@/data/mock/seed';
import { resetClock } from '@/data/mock/telemetry';
import { useAlertDetailViewModel, useAlertsViewModel } from '../viewmodels/useAlertsViewModels';
import { useFleetViewModel } from '../viewmodels/useFleetViewModel';
import { useVehicleDayViewModel } from '../viewmodels/useVehicleLiveViewModel';

jest.mock('@react-navigation/native', () => ({ ...jest.requireActual('@react-navigation/native'), useIsFocused: () => true }));
jest.mock('@/core/navigation', () => ({
  ...jest.requireActual('@/core/navigation'), navigateTo: jest.fn(),
  useAppNavigation: () => ({ navigateTo: jest.fn(), goBack: jest.fn(), canGoBack: () => true }),
}));

const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
let db: MockDatabase;

beforeEach(async () => {
  resetClock();
  db = new MockDatabase();
  await db.init(seedDatabase);
  setAdapter(new MockAdapter({ db, latencyMs: [0, 0], deterministic: true }));
  useSessionStore.setState({ userId: ID.uMD, user: db.collection('users').get(ID.uMD) });
  useDevFlags.setState({ offline: false, mockErrorRate: 0 });
  useOutboxStore.setState({ items: [], loaded: true });
  queryClient.clear();
});
afterAll(() => { queryClient.clear(); setAdapter(null); ENV.USE_MOCK_API = true; });

describe('tracking view models', () => {
  it('fleet: counts per chip and filter', async () => {
    const { result } = await renderHook(() => useFleetViewModel(), { wrapper });
    await waitFor(() => expect(result.current.vehicles.length).toBeGreaterThan(0));
    expect(result.current.counts.ALL).toBe(result.current.vehicles.length);
    await act(async () => result.current.setFilter('ALERT'));
    expect(result.current.vehicles.every(v => v.mapStatus === 'ALERT')).toBe(true);
    await act(async () => result.current.setFilter('ALL'));
    await act(async () => result.current.setSearch('zzzz'));
    await waitFor(() => expect(result.current.vehicles).toHaveLength(0));
  });
  it('alerts: segments and resolve with a remark closes the alert', async () => {
    const list = await renderHook(() => useAlertsViewModel(), { wrapper });
    await waitFor(() => expect(list.result.current.alerts.length).toBeGreaterThan(0));
    const id = list.result.current.alerts[0].id;
    const { result } = await renderHook(() => useAlertDetailViewModel(id), { wrapper });
    await waitFor(() => expect(result.current.schema).toBeDefined());
    await waitFor(() => expect(result.current.a).toBeDefined());
    expect(result.current.canResolve).toBe(true);
    await act(async () => { await result.current.resolve({ reason: 'APPROVED_WORK', remark: 'Checked with operator' }); });
    expect(db.collection('alerts').get(id)?.status).toBe('CLOSED');
    await act(async () => list.result.current.setStatus('CLOSED'));
    await waitFor(() => expect(list.result.current.alerts.map(a => a.id)).toContain(id));
  });
  it('day history: today has a route; an old date with no data shows the empty state', async () => {
    const { result } = await renderHook(() => useVehicleDayViewModel(ID.truckB), { wrapper });
    await waitFor(() => expect(result.current.d).toBeDefined());
    expect(result.current.route.length).toBeGreaterThan(1);
    await act(async () => result.current.setDate('2020-01-01T05:00:00.000Z'));
    await waitFor(() => expect(result.current.noData).toBe(true));
  });
});
