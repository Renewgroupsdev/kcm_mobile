/** Every screen id in the app (dot-separated: module.feature.screen). Pure constants: safe to import anywhere, incl. seed data. */
export const SCREEN = {
  splash: 'auth.splash', login: 'auth.login', rolePicker: 'auth.rolePicker',
  home: 'common.home', more: 'common.more', notifications: 'common.notifications', profile: 'common.profile', language: 'common.language',
  notAllowed: 'common.notAllowed', devMenu: 'common.devMenu', gallery: 'common.gallery',
  worklog: 'accounts.worklog.list', expenses: 'accounts.expense.list', expenseAdd: 'accounts.expense.add', expenseAnalysis: 'accounts.expense.analysis', liftAdd: 'accounts.vehicle.lift.add', workAssign: 'frontoffice.assign', workAssignments: 'frontoffice.assignments',
  payslips: 'accounts.payslip.list', payslipDetail: 'accounts.payslip.detail', driverDocs: 'accounts.driverdocs', expenseTeam: 'accounts.expense.team', expenseTeamEmployee: 'accounts.expense.team.employee',
  callList: 'accounts.calllist', callListCustomer: 'accounts.calllist.customer', callLog: 'accounts.calllist.log', callbacks: 'accounts.callbacks', reminders: 'accounts.reminders', customers: 'accounts.customers',
  approvals: 'accounts.approvals', fundDetail: 'accounts.fund.detail', movements: 'accounts.movements', movementDetail: 'accounts.movement.detail', movementArrival: 'accounts.movement.arrival', gadar: 'accounts.gadar', gadarAdd: 'accounts.gadar.add',
  vehicles: 'accounts.vehicles', vehicleHistory: 'accounts.vehicle.history', customerHistory: 'accounts.customer.history', ledger: 'accounts.ledger', finance: 'accounts.finance',
  workCapture: 'accounts.worklog.capture', workSummary: 'accounts.worklog.summary',
  vehicleLive: 'tracking.vehicle.live', vehicleDay: 'tracking.vehicle.day', alertDetail: 'tracking.alert.detail',
  dieselEntry: 'tracking.diesel.entry', siteDirections: 'tracking.site.directions', alertReason: 'tracking.alerts.reason',
  scan: 'inventory.scan', stock: 'inventory.stock', transfers: 'inventory.transfers', purchase: 'inventory.purchase',
  itemDetail: 'inventory.item.detail', issue: 'inventory.issue', returnItem: 'inventory.return', dieselIssue: 'inventory.diesel.issue', prCreate: 'inventory.pr.create', grnList: 'inventory.grn.list', grnCreate: 'inventory.grn.create',
  transferCreate: 'inventory.transfer.create', transferDetail: 'inventory.transfer.detail', gatePass: 'inventory.gatepass.view', returnables: 'inventory.returnables', repairs: 'inventory.repairs', inventoryApprovals: 'inventory.approvals', prDetail: 'inventory.pr.detail',
  staffAttendance: 'frontoffice.attendance', staffAttendanceDetail: 'frontoffice.attendance.detail',
  staffEmployees: 'frontoffice.employees',
  fleet: 'tracking.fleet', alerts: 'tracking.alerts',
} as const;
export type ScreenId = (typeof SCREEN)[keyof typeof SCREEN];


/** Badge keys a navigation item may use (resolved by useBadges). */
export type BadgeSource = 'approvalsPending' | 'callListCount' | 'alertsOpen' | 'transfersToReceive' | 'unreadNotifications';
