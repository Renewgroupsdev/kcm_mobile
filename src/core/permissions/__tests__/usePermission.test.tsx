import React from 'react';
import { render, screen } from '@testing-library/react-native';
import { AmountText } from '@/components/atoms';
import { Can, hasPermission, inScope } from '@/core/permissions/usePermission';
import { useSessionStore } from '@/core/session/sessionStore';
import { ThemeProvider } from '@/core/theme';
import { User } from '@/domain/models';

const user = (permissions: string[], scope?: Partial<User['scope']>) =>
  ({ id: 'u', name: 'U', phone: '1', roles: ['OPERATOR'], permissions, scope: { siteIds: [], storeIds: [], vehicleIds: [], ...scope }, language: 'en', employeeId: 'e' }) as User;

describe('hasPermission', () => {
  it('any / all / empty', () => {
    const u = user(['a', 'b']);
    expect(hasPermission(u, 'a')).toBe(true);
    expect(hasPermission(u, ['a', 'c'], 'any')).toBe(true);
    expect(hasPermission(u, ['a', 'c'], 'all')).toBe(false);
    expect(hasPermission(u, undefined)).toBe(true);
    expect(hasPermission(null, 'a')).toBe(false);
    expect(hasPermission(null, [])).toBe(true);
  });
  it('scope', () => {
    expect(inScope('*', 'x')).toBe(true);
    expect(inScope(['a'], 'a')).toBe(true);
    expect(inScope(['a'], 'b')).toBe(false);
    expect(inScope([], undefined)).toBe(false);
  });
});

describe('session expiry', () => {
  it('expired persisted session is dropped on load', async () => {
    const { setItem } = require('@/core/storage/storage');
    await setItem('kcm.session.v1', { userId: 'u-md', expiresAt: new Date(Date.now() - 1000).toISOString(), activeRole: null });
    expect(await useSessionStore.getState().load()).toBeNull();
    await setItem('kcm.session.v1', { userId: 'u-md', expiresAt: new Date(Date.now() + 60000).toISOString(), activeRole: null });
    expect((await useSessionStore.getState().load())?.userId).toBe('u-md');
    await useSessionStore.getState().clear();
    expect(useSessionStore.getState().userId).toBeNull();
  });
});

describe('components', () => {
  const wrap = (ui: React.ReactElement) => <ThemeProvider>{ui}</ThemeProvider>;
  it('<Can> shows/hides', async () => {
    useSessionStore.setState({ user: user(['x']) });
    await render(wrap(<Can permission="x"><></></Can>));
    const { rerender } = await render(wrap(<Can permission="y" fallback={<AmountText paise={1} hidden />}><AmountText paise={5} /></Can>));
    expect(screen.getByText('••••')).toBeTruthy();
    await rerender(wrap(<Can permission="x" fallback={<AmountText paise={1} hidden />}><AmountText paise={500} /></Can>));
    expect(screen.queryByText('••••')).toBeNull();
  });
  it('AmountText sensitive masks without finance.amounts.view and shows with it', async () => {
    useSessionStore.setState({ user: user([]) });
    const r = await render(wrap(<AmountText paise={1250000} sensitive />));
    expect(r.getByText('••••')).toBeTruthy();
    useSessionStore.setState({ user: user(['finance.amounts.view']) });
    await r.rerender(wrap(<AmountText paise={1250000} sensitive />));
    expect(r.queryByText('••••')).toBeNull();
  });
});
