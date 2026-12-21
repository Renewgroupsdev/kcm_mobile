import { hasPermission } from '@/core/permissions';
import { P } from '@/core/permissions/permissions';
import { atIst, ReminderProvider } from '@/core/services/reminders/ReminderScheduler';
import { istDate } from '@/core/utils/date';
import { repositories } from '@/data/repositories';

/** Daily 09:00 IST push while any returnable item is overdue (one notification, not one per item). */
export const returnablesProvider: ReminderProvider = {
  id: 'inventory.returnables',
  enabled: u => hasPermission(u, P.INV_VIEW),
  async collect({ now }) {
    const rows = await repositories.transfer.returnables(true);
    if (rows.length === 0) { return []; }
    const today = istDate(now.toISOString());
    const at = atIst(today, '09:00');
    const when = at.getTime() > now.getTime() ? at : new Date(at.getTime() + 86_400_000);
    return [{ id: 'kcm-returnables-daily', at: when, type: 'RETURNABLE_OVERDUE', title: 'Returnables overdue', body: `${rows.length} returnable items are overdue` }];
  },
};
