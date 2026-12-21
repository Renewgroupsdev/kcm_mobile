import React from 'react';
import { render, screen } from '@testing-library/react-native';
import { AmountText } from '@/components/atoms';
import { ApprovalStepper } from '@/components/organisms';
import { DynamicList } from '@/components/dynamic-list';
import { ThemeProvider } from '@/core/theme';
import { I18nProvider } from '@/app/I18nProvider';
import { initI18n } from '@/core/i18n';
import { useSessionStore } from '@/core/session/sessionStore';
import { User } from '@/domain/models';

const user = (permissions: string[]) =>
  ({ id: 'u', name: 'U', phone: '1', roles: ['SITE_INCHARGE'], permissions, scope: { siteIds: [], storeIds: [], vehicleIds: [] }, language: 'en', employeeId: 'e' }) as User;
const wrap = (ui: React.ReactElement, field = false) => render(<I18nProvider><ThemeProvider field={field}>{ui}</ThemeProvider></I18nProvider>);
beforeAll(async () => { await initI18n(); });

describe('AmountText', () => {
  it('formats paise with Indian grouping regardless of language', async () => {
    useSessionStore.setState({ user: user(['finance.amounts.view']) });
    await wrap(<AmountText paise={123456700} />);
    expect(screen.getByText('₹12,34,567')).toBeTruthy();
  });
  it('sensitive amounts are masked without finance.amounts.view and no rupee text is rendered', async () => {
    useSessionStore.setState({ user: user([]) });
    await wrap(<AmountText paise={500000} sensitive />);
    expect(screen.getByText('••••')).toBeTruthy();
    expect(screen.queryByText(/₹/)).toBeNull();
  });
  it('field mode scales text', async () => {
    useSessionStore.setState({ user: user(['finance.amounts.view']) });
    await wrap(<AmountText paise={100} variant="body" />, true);
    const flat = ([] as object[]).concat(screen.getByText('₹1').props.style).flat(3) as { fontSize?: number }[];
    expect(flat.find(x => x?.fontSize)?.fontSize).toBeGreaterThan(16);
  });
});

describe('ApprovalStepper', () => {
  it('renders every stage label', async () => {
    await wrap(<ApprovalStepper stages={[{ label: 'Accountant', state: 'approved' }, { label: 'Chief', state: 'current' }, { label: 'MD', state: 'pending' }, { label: 'Paid', state: 'pending' }]} />);
    ['Accountant', 'Chief', 'MD', 'Paid'].forEach(l => expect(screen.getByText(l)).toBeTruthy());
  });
});

describe('DynamicList', () => {
  const config = { titleField: 'name', rightTopField: { key: 'amount', format: 'amount' as const }, permissionByField: { amount: 'finance.amounts.view' } };
  const rows = [{ id: '1', name: 'Row One', amount: 250000 }];
  it('shows title and gated amount as masked without permission', async () => {
    await wrap(<DynamicList config={config} data={rows} permissions={[]} />);
    expect(screen.getByText('Row One')).toBeTruthy();
    expect(screen.queryByText(/₹/)).toBeNull();
  });
  it('shows the amount with permission', async () => {
    await wrap(<DynamicList config={config} data={rows} permissions={['finance.amounts.view']} />);
    expect(screen.getByText('₹2,500')).toBeTruthy();
  });
  it('shows an empty state and an error state', async () => {
    const { unmount } = await wrap(<DynamicList config={config} data={[]} emptyTitle="Nothing here" />);
    expect(screen.getByText('Nothing here')).toBeTruthy();
    unmount();
    await wrap(<DynamicList config={config} data={[]} error />);
    expect(screen.queryByText('Nothing here')).toBeNull();
  });
});
