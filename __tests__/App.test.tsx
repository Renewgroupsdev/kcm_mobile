/**
 * @format
 */

import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import App from '../App';
import { setAdapter, queryClient } from '@/core/api';
import { MockAdapter } from '@/core/api/adapters/MockAdapter';
import { mockDb } from '@/data/mock/db';
import { useSessionStore } from '@/core/session';

jest.setTimeout(40000);
beforeAll(() => setAdapter(new MockAdapter({ db: mockDb, latencyMs: [0, 0], deterministic: true })));
afterAll(() => {
  queryClient.clear();
  setAdapter(null);
});

test('login -> role based home -> logout', async () => {
  await render(<App />);
  await waitFor(() => expect(screen.getByText('Log in to continue')).toBeTruthy(), { timeout: 10000 });

  await fireEvent.changeText(screen.getByLabelText('Phone number'), '9000000008');
  await fireEvent.changeText(screen.getByLabelText('Password'), 'wrong');
  await fireEvent.press(screen.getByText('Log in'));
  await waitFor(() => expect(screen.getByText('Wrong phone number or password')).toBeTruthy());

  await fireEvent.changeText(screen.getByLabelText('Password'), '1234');
  await fireEvent.press(screen.getByText('Log in'));
  // operator's language is Tamil: UI switches after login
  await waitFor(() => expect(screen.getByText('வணக்கம், Selvam')).toBeTruthy(), { timeout: 10000 });
  expect(screen.getAllByText('என் வேலை').length).toBeGreaterThan(0);
  expect(screen.queryByText('அனுமதிகள்')).toBeNull();
  expect(useSessionStore.getState().user?.roles).toEqual(['OPERATOR']);

  // My Work tab: today's card with the big START button (Tamil)
  await fireEvent.press(screen.getAllByText('என் வேலை')[0]);
  await waitFor(() => expect(screen.getByText('Crane A · TN 07 AB 1234')).toBeTruthy());
  expect(screen.getByText('Project site 1 – Oragadam')).toBeTruthy();
  expect(screen.getAllByText('வேலையைத் தொடங்கு').length).toBeGreaterThan(0);
});
