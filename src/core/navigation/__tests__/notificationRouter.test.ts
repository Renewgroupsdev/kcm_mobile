import { DEFAULT_QUIET_HOURS, inQuietHours, mayDeliverAt, nextAllowedTime, NOTIFICATION_CONFIG, resolveNotification, routeFor } from '../notificationRouter';
import { SCREEN } from '../screenIds';

const screenIds = new Set<string>(Object.values(SCREEN));
// IST 21:30 = 16:00 UTC, IST 06:30 = 01:00 UTC, IST 12:00 = 06:30 UTC
const ist = (utc: string) => new Date(`2026-12-21T${utc}:00.000Z`);

describe('NotificationRouter', () => {
  it('every configured type opens a real screen and has a channel + priority', () => {
    Object.entries(NOTIFICATION_CONFIG).forEach(([type, r]) => {
      expect(screenIds.has(r.screenId)).toBe(true);
      expect(['approvals', 'alerts', 'reminders', 'general']).toContain(r.channel);
      expect(['critical', 'normal', 'low']).toContain(r.priority);
      expect(resolveNotification(type, 'e1').params).toEqual({ id: 'e1' });
    });
  });
  it('covers the spec types and the legacy names the server sends', () => {
    ['FUND_PENDING_STAGE', 'FUND_REJECTED', 'MOVEMENT_SPECIAL_PENDING', 'EWAY_EXPIRING', 'CALL_BACK_DUE', 'PROMISE_DUE', 'DAILY_CALL_LIST', 'EMI_DUE', 'RENEWAL_DUE',
      'TAX_WINDOW_OPEN', 'OVERTIME_RECORDED', 'PR_PENDING', 'TRANSFER_PENDING', 'TRANSFER_INCOMING', 'TRANSFER_DISCREPANCY', 'RETURNABLE_OVERDUE', 'ALERT_REASON_REQUESTED']
      .forEach(t => expect(NOTIFICATION_CONFIG[t]).toBeDefined());
    expect(routeFor('TRACKING_ALERT_FUEL_DROP').screenId).toBe(SCREEN.alertDetail);
    expect(routeFor('ALERT').screenId).toBe(SCREEN.alertDetail);
    expect(routeFor('FUND_STAGE').screenId).toBe(SCREEN.fundDetail);
    expect(routeFor('SOMETHING_NEW').screenId).toBe(SCREEN.notifications);
  });
  it('approvals open the detail screen (never an approve action)', () => {
    ['FUND_PENDING_STAGE', 'MOVEMENT_SPECIAL_PENDING', 'PR_PENDING', 'TRANSFER_PENDING'].forEach(t => expect(NOTIFICATION_CONFIG[t].channel).toBe('approvals'));
  });
});

describe('quiet hours 21:00-07:00 IST', () => {
  it('detects the window across midnight', () => {
    expect(inQuietHours(ist('16:00'))).toBe(true); // 21:30
    expect(inQuietHours(ist('01:00'))).toBe(true); // 06:30
    expect(inQuietHours(ist('06:30'))).toBe(false); // 12:00
    expect(inQuietHours(ist('01:30'))).toBe(false); // 07:00 exactly
    expect(inQuietHours(ist('15:30'))).toBe(true); // 21:00 exactly: start is inclusive
  });
  it('critical notifications ignore quiet hours; others move to 07:00 IST', () => {
    expect(mayDeliverAt('critical', ist('16:00'))).toBe(true);
    expect(mayDeliverAt('normal', ist('16:00'))).toBe(false);
    expect(nextAllowedTime(ist('16:00')).toISOString()).toBe('2026-12-22T01:30:00.000Z');
    expect(nextAllowedTime(ist('06:30'))).toEqual(ist('06:30'));
    expect(DEFAULT_QUIET_HOURS).toEqual({ start: '21:00', end: '07:00' });
  });
});
