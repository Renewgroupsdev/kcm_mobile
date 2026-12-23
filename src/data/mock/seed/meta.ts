import { MockDatabase } from '../db';
import { AppNotification } from '@/domain/models';
import { workflowDefs } from './workflows';
import { ID } from './ids';
import { at } from './helpers';
export { seedNavigation } from './navigation';

/** Workflows and master lists (dropdown sources). */
export function seedMasters(db: MockDatabase): void {
  workflowDefs.forEach(w => db.collection('workflows').insert(w));
  const m = (type: string, items: [string, string][]) =>
    db.collection('masters').insert({ id: type, type, items: items.map(([value, labelKey]) => ({ value, labelKey })) });
  m('expense-categories', [['FOOD', 'master.expense.food'], ['ROOM', 'master.expense.room'], ['TRAVEL', 'master.expense.travel'], ['TOLL', 'master.expense.toll'], ['DIESEL', 'master.expense.diesel'], ['REPAIR', 'master.expense.repair'], ['SPARE_PARTS', 'master.expense.spareParts'], ['LOADING', 'master.expense.loading'], ['PHONE', 'master.expense.phone'], ['TEA', 'master.expense.tea'], ['STATIONERY', 'master.expense.stationery'], ['COURIER', 'master.expense.courier'], ['PARKING', 'master.expense.parking'], ['CLEANING', 'master.expense.cleaning'], ['MEDICAL', 'master.expense.medical'], ['STAFF_ADVANCE', 'master.expense.staffAdvance'], ['OTHER', 'master.expense.other']]);
  m('departments', [['Stores', 'master.dept.stores'], ['Purchase', 'master.dept.purchase'], ['Accounts', 'master.dept.accounts'], ['Operations', 'master.dept.operations']]);
  m('alert-reasons', [['APPROVED_WORK', 'master.reason.approved'], ['FUEL_TRANSFER', 'master.reason.fuel'], ['REPAIR', 'master.reason.repair'], ['DEVICE_ISSUE', 'master.reason.device'], ['OTHER', 'master.reason.other']]);
}

/** A few starting notifications so the inbox is not empty. */
export function seedNotifications(db: MockDatabase): void {
  const n = (i: number, userId: string, type: string, key: string, params: AppNotification['bodyParams'], entityType: string, entityId: string, off: number): AppNotification => ({
    id: `nt-${i}`, userId, type, titleKey: key, bodyParams: params, entityType, entityId, createdAt: at('10:00', off), read: false,
  });
  db.collection('notifications').insertMany([
    n(1, ID.uStores, 'FUND_STAGE', 'notification.fund.pending', { number: 'FR/2026/0036' }, 'fund', 'fr-36', 0),
    n(2, ID.uPurchase, 'FUND_STAGE', 'notification.fund.pending', { number: 'FR/2026/0037' }, 'fund', 'fr-37', -1),
    n(3, ID.uChief, 'FUND_STAGE', 'notification.fund.pending', { number: 'FR/2026/0038' }, 'fund', 'fr-38', -2),
    n(4, ID.uMD, 'FUND_STAGE', 'notification.fund.pending', { number: 'FR/2026/0039' }, 'fund', 'fr-39', -3),
    n(5, ID.uMD, 'MOVEMENT', 'notification.movement.approval', { vehicle: 'Crane A' }, 'movement', 'mv-1', 0),
    n(6, ID.uMD, 'ALERT', 'notification.alert.new', { vehicle: 'JCB C', type: 'LEFT_SITE' }, 'alert', 'al-4', 0),
    n(7, ID.uSite, 'ALERT', 'notification.alert.new', { vehicle: 'JCB C', type: 'LEFT_SITE' }, 'alert', 'al-4', 0),
    n(8, ID.uAcc, 'CALLBACK', 'notification.call.callback', { customer: 'Customer D' }, 'customer', ID.custD, 0),
    n(9, ID.uOperator, 'WORK', 'notification.work.assigned', { vehicle: 'Crane A' }, 'assignment', 'wa-today-operator', 0),
  ]);
}
