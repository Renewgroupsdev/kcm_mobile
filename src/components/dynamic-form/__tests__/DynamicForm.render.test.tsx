import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { ThemeProvider } from '@/core/theme';
import { I18nProvider } from '@/app/I18nProvider';
import { initI18n } from '@/core/i18n';
import { DynamicForm } from '@/components/dynamic-form';
import { expenseSchema } from '@/modules/common/screens/gallery/sampleData';
import { ComponentGalleryScreen } from '@/modules/common/screens/ComponentGalleryScreen';
import { SafeAreaProvider } from 'react-native-safe-area-context';

const wrap = async (ui: React.ReactElement) =>
  await render(
    <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 360, height: 800 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}>
      <I18nProvider><ThemeProvider>{ui}</ThemeProvider></I18nProvider>
    </SafeAreaProvider>,
  );

beforeAll(async () => {
  await initI18n();
});

describe('DynamicForm (rendered)', () => {
  it('shows required errors on empty submit and does not call onSubmit', async () => {
    const onSubmit = jest.fn();
    await wrap(<DynamicForm schema={expenseSchema} onSubmit={onSubmit} context={{ permissions: [] }} />);
    await fireEvent.press(screen.getByText('Save expense'));
    await waitFor(() => expect(screen.getAllByText('This field is required').length).toBeGreaterThan(0));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('recomputes total = qty x rate live', async () => {
    await wrap(<DynamicForm schema={expenseSchema} onSubmit={jest.fn()} context={{ permissions: [] }} />);
    await fireEvent.changeText(screen.getByLabelText('Quantity'), '20');
    await fireEvent.changeText(screen.getByLabelText('Rate'), '900');
    await waitFor(() => expect(screen.getByText('₹18,000.00')).toBeTruthy());
  });

  it('visibleWhen reveals the note only for OTHER', async () => {
    await wrap(<DynamicForm schema={expenseSchema} onSubmit={jest.fn()} context={{ permissions: [] }} initialValues={{ category: 'OTHER' }} />);
    expect(screen.getByLabelText('Describe the expense')).toBeTruthy();
  });
});

describe('ComponentGalleryScreen', () => {
  it('renders without crashing', async () => {
    await wrap(<ComponentGalleryScreen />);
    expect(screen.getByText('Component gallery')).toBeTruthy();
    expect(screen.getAllByText('₹1,30,881').length).toBeGreaterThan(0);
    expect(screen.getAllByText('••••').length).toBeGreaterThan(0);
  });
});
