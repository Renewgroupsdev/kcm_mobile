import { MockDatabase } from '../db';
import { DashboardWidget, NavigationItem, Role } from '@/domain/models';
import { SCREEN } from '@/core/navigation/screenIds';
import { P } from '@/core/permissions/permissions';

/**
 * Navigation + dashboard widgets per role. Edit here (then Reset DB in the Dev Menu) to change
 * what each role sees: no app code changes needed.
 * "More" is always added by the app; MENU items fill it.
 */
type TabDef = [screenId: string, labelKey: string, icon: string, permissions?: string[], badgeSource?: string];

const HOME: TabDef = [SCREEN.home, 'nav.home', 'view-dashboard'];
const T = {
  work: [SCREEN.worklog, 'nav.myWork', 'crane', [P.WORKLOG_CREATE]] as TabDef,
  expenses: [SCREEN.expenses, 'nav.expenses', 'receipt-text', [P.EXPENSE_CREATE]] as TabDef,
  alertsOwn: [SCREEN.alerts, 'nav.alerts', 'bell-alert', [P.ALERT_REASON], 'alertsOpen'] as TabDef,
  callList: [SCREEN.callList, 'nav.callList', 'phone-in-talk', [P.CALL_VIEW], 'callListCount'] as TabDef,
  reminders: [SCREEN.reminders, 'nav.reminders', 'calendar-clock', [P.REMINDER_VIEW]] as TabDef,
  customers: [SCREEN.customers, 'nav.customers', 'account-group', [P.CUSTOMER_HISTORY]] as TabDef,
  approvals: [SCREEN.approvals, 'nav.approvals', 'check-decagram', [P.FUND_VIEW], 'approvalsPending'] as TabDef,
  fleet: [SCREEN.fleet, 'nav.fleet', 'map-marker-radius', [P.TRACKING_VIEW]] as TabDef,
  vehicles: [SCREEN.vehicles, 'nav.vehicles', 'truck', [P.VEHICLE_HISTORY]] as TabDef,
  gadar: [SCREEN.gadar, 'nav.gadar', 'bridge', [P.GADAR_CREATE]] as TabDef,
  scan: [SCREEN.scan, 'nav.scan', 'barcode-scan', [P.INV_ISSUE]] as TabDef,
  stock: [SCREEN.stock, 'nav.stock', 'warehouse', [P.INV_VIEW]] as TabDef,
  transfers: [SCREEN.transfers, 'nav.transfers', 'swap-horizontal', [P.TRANSFER_REQUEST], 'transfersToReceive'] as TabDef,
  staffAttendance: [SCREEN.staffAttendance, 'nav.staffAttendance', 'account-clock', [P.ATTENDANCE_VIEW]] as TabDef,
  staffEmployees: [SCREEN.staffEmployees, 'nav.employees', 'account-group', [P.EXPENSE_PROXY]] as TabDef,
  payslips: [SCREEN.payslips, 'nav.payslips', 'file-document-outline', [P.PAYSLIP_VIEW]] as TabDef,
};

const TABS: [Role[], TabDef[]][] = [
  [['OPERATOR', 'DRIVER'], [HOME, T.work, T.expenses, T.alertsOwn]],
  [['ACCOUNTANT'], [HOME, T.callList, T.reminders, T.customers]],
  [['CHIEF_ACCOUNTANT'], [HOME, T.approvals, T.callList, T.customers]],
  [['MD'], [HOME, T.approvals, T.fleet, T.vehicles]],
  [['SITE_INCHARGE'], [HOME, T.fleet, T.gadar, T.vehicles]],
  [['STOREKEEPER'], [HOME, T.scan, T.stock, T.transfers]],
  [['STORES_APPROVER', 'PURCHASE_APPROVER'], [HOME, T.approvals, T.stock]],
  [['EMPLOYEE'], [HOME, T.expenses, T.payslips]],
  [['FRONT_OFFICE'], [HOME, T.staffAttendance, T.staffEmployees, T.expenses]],
];

const MENU: [section: string, items: [...TabDef, badge?: string][]][] = [
  ['nav.section.accounts', [
    [SCREEN.callList, 'nav.callList', 'phone-in-talk', [P.CALL_VIEW], 'callListCount'],
    [SCREEN.reminders, 'nav.reminders', 'calendar-clock', [P.REMINDER_VIEW]],
    [SCREEN.customers, 'nav.customers', 'account-group', [P.CUSTOMER_HISTORY]],
    [SCREEN.approvals, 'nav.approvals', 'check-decagram', [P.FUND_VIEW], 'approvalsPending'],
    [SCREEN.movements, 'nav.movements', 'transfer', [P.MOVEMENT_VIEW]],
    [SCREEN.gadar, 'nav.gadar', 'bridge', [P.GADAR_VIEW]],
    [SCREEN.vehicles, 'nav.vehicles', 'truck', [P.VEHICLE_HISTORY]],
    [SCREEN.finance, 'nav.finance', 'chart-line', [P.FINANCE_VIEW]],
    [SCREEN.expenseTeam, 'expense.team', 'account-cash', [P.FINANCE_AMOUNTS]],
  ]],
  ['nav.section.inventory', [
    [SCREEN.stock, 'nav.stock', 'warehouse', [P.INV_VIEW]],
    [SCREEN.scan, 'nav.scan', 'barcode-scan', [P.INV_ISSUE]],
    [SCREEN.grnList, 'inv.grn.title', 'package-down', [P.INV_GRN]],
    [SCREEN.dieselIssue, 'inv.dieselIssue', 'gas-station', [P.INV_DIESEL]],
    [SCREEN.transfers, 'nav.transfers', 'swap-horizontal', [P.TRANSFER_REQUEST], 'transfersToReceive'],
    [SCREEN.transfers, 'nav.transfers', 'swap-horizontal', [P.TRANSFER_APPROVE], 'transfersToReceive'],
    [SCREEN.purchase, 'nav.purchase', 'cart-outline', [P.INV_PURCHASE_REQ]],
    [SCREEN.purchase, 'nav.purchase', 'cart-outline', [P.PURCHASE_APPROVE]],
    [SCREEN.returnables, 'inv.ret.title', 'clock-alert-outline', [P.INV_VIEW]],
    [SCREEN.repairs, 'inv.rep.title', 'wrench', [P.INV_REPAIR]],
    [SCREEN.inventoryApprovals, 'nav.inventoryApprovals', 'check-decagram', [P.TRANSFER_APPROVE]],
    [SCREEN.inventoryApprovals, 'nav.inventoryApprovals', 'check-decagram', [P.PURCHASE_APPROVE]],
  ]],
  ['nav.section.tracking', [
    [SCREEN.fleet, 'nav.fleet', 'map-marker-radius', [P.TRACKING_VIEW]],
    [SCREEN.alerts, 'nav.alerts', 'bell-alert', [P.ALERT_VIEW], 'alertsOpen'],
    [SCREEN.alerts, 'nav.alerts', 'bell-alert', [P.ALERT_REASON], 'alertsOpen'],
  ]],
  ['nav.section.frontoffice', [
    [SCREEN.staffAttendance, 'nav.staffAttendance', 'account-clock', [P.ATTENDANCE_VIEW]],
    [SCREEN.staffEmployees, 'nav.employees', 'account-group', [P.EXPENSE_PROXY]],
    [SCREEN.workAssignments, 'nav.assigned', 'clipboard-text-clock', [P.WORK_ASSIGN]],
    [SCREEN.vehicles, 'nav.vehicleWork', 'truck', [P.VEHICLE_WORK]],
    [SCREEN.liftAdd, 'lift.add', 'crane', [P.LIFT_ADD]],
  ]],
  ['nav.section.me', [
    [SCREEN.worklog, 'nav.myWork', 'crane', [P.WORKLOG_CREATE]],
    [SCREEN.expenses, 'nav.expenses', 'receipt-text', [P.EXPENSE_CREATE]],
    [SCREEN.expenseAnalysis, 'spend.title', 'chart-box', [P.EXPENSE_VIEW]],
    [SCREEN.payslips, 'nav.payslips', 'file-document-outline', [P.PAYSLIP_VIEW]],
    [SCREEN.dieselEntry, 'nav.dieselEntry', 'gas-station', [P.DIESEL_ENTRY]],
    [SCREEN.siteDirections, 'directions.title', 'directions', [P.WORKLOG_CREATE]],
    [SCREEN.driverDocs, 'nav.driverDocs', 'card-account-details-outline', [P.DRIVER_DOCS]],
  ]],
];

export function seedNavigation(db: MockDatabase): void {
  const nav: NavigationItem[] = [];
  TABS.forEach(([roles, tabs]) =>
    tabs.forEach(([screenId, labelKey, icon, permissions = [], badgeSource], i) =>
      nav.push({ id: `tab-${roles.join('_')}-${i}`, screenId, labelKey, icon, placement: 'TAB', order: i, permissions, roles, badgeSource }),
    ),
  );
  let n = 0;
  MENU.forEach(([sectionKey, items]) =>
    items.forEach(([screenId, labelKey, icon, permissions = [], badgeSource]) =>
      nav.push({ id: `menu-${n}`, screenId, labelKey, icon, placement: 'MENU', order: n++, permissions, sectionKey, badgeSource }),
    ),
  );
  nav.push(
    { id: 'quick-expense', screenId: SCREEN.expenseAdd, labelKey: 'nav.addExpense', icon: 'receipt-text-plus', placement: 'QUICK', order: 0, permissions: [P.EXPENSE_CREATE] },
    { id: 'quick-staff-attendance', screenId: SCREEN.staffAttendance, labelKey: 'nav.staffAttendance', icon: 'account-clock', placement: 'QUICK', order: 0, permissions: [P.ATTENDANCE_MARK] },
    { id: 'quick-lift', screenId: SCREEN.liftAdd, labelKey: 'lift.add', icon: 'crane', placement: 'QUICK', order: 2, permissions: [P.LIFT_ADD] },
    { id: 'quick-assign', screenId: SCREEN.workAssignments, labelKey: 'nav.assign', icon: 'clipboard-plus', placement: 'QUICK', order: 3, permissions: [P.WORK_ASSIGN] },
    { id: 'quick-staff-employees', screenId: SCREEN.staffEmployees, labelKey: 'nav.employees', icon: 'account-group', placement: 'QUICK', order: 1, permissions: [P.EXPENSE_PROXY] },
    { id: 'quick-diesel', screenId: SCREEN.dieselEntry, labelKey: 'nav.dieselEntry', icon: 'gas-station', placement: 'QUICK', order: 2, permissions: [P.DIESEL_ENTRY] },
    { id: 'quick-scan', screenId: SCREEN.scan, labelKey: 'nav.scan', icon: 'barcode-scan', placement: 'QUICK', order: 1, permissions: [P.INV_ISSUE] },
  );
  db.collection('navigation').insertMany(nav);

  const w = (order: number, roles: Role[], type: DashboardWidget['type'], id: string, dataSource: string, size: 'full' | 'half', permissions: string[] = [], config?: DashboardWidget['config']): DashboardWidget =>
    ({ id: `${id}-${roles.join('_')}`, type, titleKey: `dash.${id}`, dataSource, size, order, permissions, roles, config });
  const md: Role[] = ['MD'];
  const acc: Role[] = ['ACCOUNTANT', 'CHIEF_ACCOUNTANT'];
  const site: Role[] = ['SITE_INCHARGE'];
  const store: Role[] = ['STOREKEEPER'];
  const front: Role[] = ['FRONT_OFFICE'];
  const ops: Role[] = ['OPERATOR', 'DRIVER'];
  const appr: Role[] = ['STORES_APPROVER', 'PURCHASE_APPROVER', 'CHIEF_ACCOUNTANT'];
  db.collection('widgets').insertMany([
    w(0, md, 'KPI', 'monthFinance', 'finance.summary.month', 'full', [P.FINANCE_VIEW], { sensitive: true }),
    w(1, md, 'LIST', 'approvalsPending', 'approvals.pending', 'full', [P.FUND_VIEW]),
    w(2, md, 'ALERT_STRIP', 'openAlerts', 'tracking.alerts.open', 'full', [P.ALERT_VIEW]),
    w(3, md, 'CHART', 'vehiclesStatus', 'tracking.vehicles.status', 'full', [P.TRACKING_VIEW]),
    w(4, md, 'LIST', 'topVehicles', 'finance.vehicle.top5', 'full', [P.FINANCE_VIEW], { sensitive: true }),
    w(5, md, 'KPI', 'overdueReceivables', 'receivables.overdue', 'half', [P.FINANCE_VIEW], { sensitive: true }),

    w(0, acc, 'KPI', 'callToday', 'calllist.today', 'full', [P.CALL_VIEW]),
    w(1, acc, 'KPI', 'overdueReceivables', 'receivables.overdue', 'half', [P.CALL_VIEW], { sensitive: true }),
    w(2, acc, 'KPI', 'renewalsDue', 'reminders.due', 'half', [P.REMINDER_VIEW]),
    w(3, ['CHIEF_ACCOUNTANT'], 'LIST', 'approvalsPending', 'approvals.pending', 'full', [P.FUND_VIEW]),

    w(0, site, 'KPI', 'monthFinance', 'finance.summary.month', 'full', [], { sensitive: true }),
    w(1, site, 'KPI', 'myVehicles', 'tracking.vehicles.mine', 'half', [P.TRACKING_VIEW]),
    w(2, site, 'ALERT_STRIP', 'openAlerts', 'tracking.alerts.open', 'full', [P.ALERT_VIEW]),
    w(3, site, 'KPI', 'transfersToReceive', 'transfers.toReceive', 'half', [P.TRANSFER_RECEIVE]),
    w(4, site, 'KPI', 'gadarMonth', 'gadar.month', 'half', [P.GADAR_VIEW]),

    w(0, store, 'KPI', 'lowStock', 'stock.low', 'half', [P.INV_VIEW]),
    w(1, store, 'KPI', 'poAwaiting', 'po.awaiting', 'half', [P.INV_GRN]),
    w(2, store, 'KPI', 'transfersToDispatch', 'transfers.toDispatch', 'half', [P.TRANSFER_DISPATCH]),
    w(3, store, 'KPI', 'transfersToReceive', 'transfers.toReceive', 'half', [P.TRANSFER_RECEIVE]),
    w(4, store, 'KPI', 'returnablesOverdue', 'returnables.overdue', 'half', [P.INV_VIEW]),

    w(0, ops, 'TODAY_WORK', 'todayWork', 'worklog.today', 'full', [P.WORKLOG_CREATE]),
    w(1, ops, 'REPORT', 'myReport', 'report.month', 'full', [P.EXPENSE_VIEW]),
    w(2, ops, 'ALERT_STRIP', 'myVehicleAlerts', 'tracking.alerts.mine', 'full', [P.ALERT_REASON]),
    w(3, ops, 'SHORTCUTS', 'shortcuts', 'static', 'full', [], { items: [{ screenId: SCREEN.siteDirections, icon: 'directions', labelKey: 'dash.siteDirections' }, { screenId: SCREEN.dieselEntry, icon: 'gas-station', labelKey: 'nav.dieselEntry' }] }),

    w(0, ['STORES_APPROVER', 'PURCHASE_APPROVER'], 'LIST', 'approvalsPending', 'approvals.pending', 'full', [P.FUND_VIEW]),
    w(1, appr, 'LIST', 'recentUpdates', 'notifications.recent', 'full', [P.NOTIFICATIONS]),

    w(0, ['EMPLOYEE'], 'REPORT', 'myReport', 'report.month', 'full', [P.EXPENSE_VIEW]),
    w(1, ['EMPLOYEE'], 'LIST', 'lastPayslip', 'payslip.last', 'full', [P.PAYSLIP_VIEW]),

    w(0, front, 'OVERVIEW', 'frontOverview', 'frontoffice.overview', 'full', [P.ATTENDANCE_VIEW]),
    w(1, front, 'VEHICLE_WORK', 'vehicleWork', 'frontoffice.work', 'full', [P.VEHICLE_WORK]),
  ]);
}
