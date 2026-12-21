import { hasPermission } from '@/core/permissions';
import { P } from '@/core/permissions/permissions';
import { atIst, ReminderCandidate, ReminderProvider } from '@/core/services/reminders/ReminderScheduler';
import { istDate } from '@/core/utils/date';
import { formatINR } from '@/core/utils/money';
import { repositories } from '@/data/repositories';

const DAY = 86_400_000;
const nextNine = (now: Date): Date => {
  const today = atIst(istDate(now.toISOString()), '09:00');
  return today.getTime() > now.getTime() ? today : new Date(today.getTime() + DAY);
};

/** ONE "customers to call today" notification at AppConfig.callListHourLocal (today, or tomorrow once the hour has passed). */
export const callListProvider: ReminderProvider = {
  id: 'followup.calllist',
  enabled: u => hasPermission(u, P.CALL_VIEW),
  async collect({ now, config }) {
    const today = istDate(now.toISOString());
    const list = await repositories.billing.callList(today);
    if (list.length === 0) { return []; }
    const at = atIst(today, config.callListHourLocal);
    return [{
      id: `kcm-calllist-${today}`, at, type: 'DAILY_CALL_LIST', title: 'Payment follow-up',
      body: `${list.length} customers to call today, ${formatINR(list.reduce((s, i) => s + i.dueNow, 0))} overdue`,
    }];
  },
};

/** Call-back time and promised-payment day, from the call logs (so they survive reinstall / device change). */
export const callbackProvider: ReminderProvider = {
  id: 'followup.callbacks',
  enabled: u => hasPermission(u, P.CALL_VIEW),
  async collect() {
    const out: ReminderCandidate[] = [];
    for (const c of await repositories.billing.callbacks()) {
      if (c.callbackAt) {
        out.push({ id: `kcm-cb-${c.customerId}`, at: new Date(c.callbackAt), type: 'CALL_BACK_DUE', title: 'Call back', body: c.customerName, entityId: c.customerId });
      }
      if (c.promisedDate) {
        out.push({ id: `kcm-pp-${c.customerId}`, at: atIst(istDate(c.promisedDate), '10:00'), type: 'PROMISE_DUE', title: 'Promised payment due today', body: c.customerName, entityId: c.customerId });
      }
    }
    return out;
  },
};

/** Renewals, EMI and tax at 09:00 IST; e-way bills `ewayReminderHours` before they expire. */
export const dueProvider: ReminderProvider = {
  id: 'followup.due',
  enabled: u => hasPermission(u, P.REMINDER_VIEW) || hasPermission(u, P.CALL_VIEW),
  async collect({ now, config }) {
    const out: ReminderCandidate[] = [];
    for (const d of await repositories.billing.dueReminders()) {
      if (d.status === 'PAID') { continue; }
      if (d.kind === 'EWAY') {
        const at = new Date(Date.parse(d.dueDate) - config.ewayReminderHours * 3_600_000);
        out.push({ id: `kcm-eway-${d.id}`, at, type: 'EWAY_EXPIRING', title: `${d.vehicleName ?? ''} ${d.title}`.trim(), body: `E-way bill expires ${istDate(d.dueDate)}`, entityId: d.id });
        continue;
      }
      out.push({
        id: `kcm-due-${d.id}-${istDate(now.toISOString())}`, at: nextNine(now), entityId: d.id,
        type: d.kind === 'EMI' ? 'EMI_DUE' : d.kind === 'TAX' ? 'TAX_WINDOW_OPEN' : 'RENEWAL_DUE',
        title: `${d.vehicleName ?? ''} ${d.title}`.trim(), body: `Due ${istDate(d.dueDate)}`,
      });
    }
    return out;
  },
};
