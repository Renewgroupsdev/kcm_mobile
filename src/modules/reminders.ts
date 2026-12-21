import { registerReminderProvider } from '@/core/services/reminders/ReminderScheduler';
import { callbackProvider, callListProvider, dueProvider } from './accounts/services/reminderProviders';
import { returnablesProvider } from './inventory/services/reminderProviders';

/** Every module's reminder providers. Add new ones here; the scheduler (core/services/reminders) does the rest. */
export function registerReminderProviders(): void {
  [callListProvider, callbackProvider, dueProvider, returnablesProvider].forEach(registerReminderProvider);
}
