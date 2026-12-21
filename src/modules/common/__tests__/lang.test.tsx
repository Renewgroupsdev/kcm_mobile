import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { I18nProvider } from '@/app/I18nProvider';
import { initI18n, i18n } from '@/core/i18n';
import { registry, SCREEN } from '@/core/navigation';
import { ThemeProvider } from '@/core/theme';
import { registerCommonScreens } from '../index';
import { LanguageScreen } from '../screens/LanguageScreen';

jest.mock('@/core/navigation', () => ({ ...jest.requireActual('@/core/navigation'), useAppNavigation: () => ({ goBack: jest.fn(), canGoBack: () => true }) }));
jest.mock('react-native-safe-area-context', () => ({ ...jest.requireActual('react-native-safe-area-context'), SafeAreaView: require('react-native').View }));

beforeAll(async () => { await initI18n(); });

describe('Language screen', () => {
  it('is registered and allowed for any signed-in user', () => {
    registerCommonScreens();
    expect(registry.get(SCREEN.language)).toBeDefined();
    expect(registry.isAllowed(SCREEN.language, { permissions: [] })).toBe(true);
  });
  it('applies the chosen language only after OK', async () => {
    await i18n.changeLanguage('en');
    await render(<I18nProvider><ThemeProvider><LanguageScreen /></ThemeProvider></I18nProvider>);
    await fireEvent.press(screen.getByLabelText('தமிழ்'));
    expect(i18n.language).toBe('en');
    await fireEvent.press(screen.getByText('OK'));
    expect(i18n.language).toBe('ta');
    expect(i18n.t('lang.title')).toBe('மொழி');
    await i18n.changeLanguage('en');
    expect(i18n.t('lang.title')).toBe('Language');
  });
});
