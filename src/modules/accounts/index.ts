import { registry, SCREEN } from '@/core/navigation';
import { P } from '@/core/permissions/permissions';
import { makeComingSoon } from '@/modules/common/screens/ComingSoonScreen';
import { ApprovalInboxScreen, FundDetailScreen, GadarAddScreen, GadarListScreen, MovementArrivalScreen, MovementDetailScreen, MovementListScreen } from './screens';
import { CustomerHistoryScreen, CustomerSearchScreen, FinanceScreen, LedgerScreen, VehicleHistoryScreen, VehicleSearchScreen } from './screens';
import { DriverDocsScreen, ExpenseAddScreen, ExpenseAnalysisScreen, LiftAddScreen, ExpenseListScreen, ExpenseTeamEmployeeScreen, ExpenseTeamScreen, PayslipDetailScreen, PayslipListScreen } from './screens';
import { CallbacksScreen, CallListScreen, CustomerFollowUpScreen, LogCallScreen, RemindersScreen } from './screens';
import { WorkCaptureScreen } from './screens/WorkCaptureScreen';
import { WorkListScreen } from './screens/WorkListScreen';
import { WorkSummaryScreen } from './screens/WorkSummaryScreen';

export * from './screens';
export * from './screens/WorkCaptureScreen';
export * from './screens/WorkListScreen';
export * from './screens/WorkSummaryScreen';

/** Placeholders until the module prompts build the real screens (re-register the same id to replace). */
export function registerAccountsScreens(): void {
  registry.registerMany([
    { id: SCREEN.worklog, component: makeComingSoon('nav.myWork'), titleKey: 'nav.myWork', icon: 'crane', permissions: [P.WORKLOG_CREATE], module: 'accounts', headerShown: false },
    { id: SCREEN.expenses, component: makeComingSoon('nav.expenses'), titleKey: 'nav.expenses', icon: 'receipt-text', permissions: [P.EXPENSE_CREATE], module: 'accounts', headerShown: false },
    { id: SCREEN.expenseAdd, component: makeComingSoon('nav.addExpense'), titleKey: 'nav.addExpense', icon: 'receipt-text-plus', permissions: [P.EXPENSE_CREATE], module: 'accounts', headerShown: false },
    { id: SCREEN.payslips, component: makeComingSoon('nav.payslips'), titleKey: 'nav.payslips', icon: 'file-document-outline', permissions: [P.PAYSLIP_VIEW], module: 'accounts', headerShown: false },
    { id: SCREEN.driverDocs, component: makeComingSoon('nav.driverDocs'), titleKey: 'nav.driverDocs', icon: 'card-account-details-outline', permissions: [P.DRIVER_DOCS], module: 'accounts', headerShown: false },
    { id: SCREEN.callList, component: makeComingSoon('nav.callList'), titleKey: 'nav.callList', icon: 'phone-in-talk', permissions: [P.CALL_VIEW], module: 'accounts', headerShown: false },
    { id: SCREEN.reminders, component: makeComingSoon('nav.reminders'), titleKey: 'nav.reminders', icon: 'calendar-clock', permissions: [P.REMINDER_VIEW], module: 'accounts', headerShown: false },
    { id: SCREEN.customers, component: makeComingSoon('nav.customers'), titleKey: 'nav.customers', icon: 'account-group', permissions: [P.CUSTOMER_HISTORY], module: 'accounts', headerShown: false },
    { id: SCREEN.approvals, component: makeComingSoon('nav.approvals'), titleKey: 'nav.approvals', icon: 'check-decagram', permissions: [P.FUND_VIEW], module: 'accounts', headerShown: false },
    { id: SCREEN.movements, component: makeComingSoon('nav.movements'), titleKey: 'nav.movements', icon: 'transfer', permissions: [P.MOVEMENT_VIEW], module: 'accounts', headerShown: false },
    { id: SCREEN.gadar, component: makeComingSoon('nav.gadar'), titleKey: 'nav.gadar', icon: 'bridge', permissions: [P.GADAR_VIEW, P.GADAR_CREATE], module: 'accounts', headerShown: false },
    { id: SCREEN.vehicles, component: makeComingSoon('nav.vehicles'), titleKey: 'nav.vehicles', icon: 'truck', permissions: [P.VEHICLE_HISTORY], module: 'accounts', headerShown: false },
    { id: SCREEN.finance, component: makeComingSoon('nav.finance'), titleKey: 'nav.finance', icon: 'chart-line', permissions: [P.FINANCE_VIEW], module: 'accounts', headerShown: false },
    // --- Module A1: operator work log (replaces the placeholder above) ---
    { id: SCREEN.worklog, component: WorkListScreen, titleKey: 'nav.myWork', icon: 'crane', permissions: [P.WORKLOG_CREATE, P.WORKLOG_VIEW], module: 'accounts', headerShown: false },
    { id: SCREEN.workCapture, component: WorkCaptureScreen, titleKey: 'worklog.capture', icon: 'camera', permissions: [P.WORKLOG_CREATE], presentation: 'fullScreenModal', module: 'accounts', headerShown: false },
    { id: SCREEN.workSummary, component: WorkSummaryScreen, titleKey: 'worklog.summary', icon: 'file-document-outline', permissions: [P.WORKLOG_VIEW], module: 'accounts', headerShown: false },
    // --- Module A2: payment follow-up + reminders ---
    { id: SCREEN.callList, component: CallListScreen, titleKey: 'nav.callList', icon: 'phone-in-talk', permissions: [P.CALL_VIEW], module: 'accounts', headerShown: false },
    { id: SCREEN.callListCustomer, component: CustomerFollowUpScreen, titleKey: 'nav.customers', icon: 'account', permissions: [P.CALL_VIEW], module: 'accounts', headerShown: false },
    { id: SCREEN.callLog, component: LogCallScreen, titleKey: 'followup.logCall', icon: 'phone-log', permissions: [P.CALL_LOG], presentation: 'modal', module: 'accounts', headerShown: false },
    { id: SCREEN.callbacks, component: CallbacksScreen, titleKey: 'followup.callbacks', icon: 'phone-clock', permissions: [P.CALL_VIEW], module: 'accounts', headerShown: false },
    { id: SCREEN.reminders, component: RemindersScreen, titleKey: 'nav.reminders', icon: 'calendar-clock', permissions: [P.REMINDER_VIEW], module: 'accounts', headerShown: false },
    // --- Module A3: approvals engine, machinery movement, Gadar ---
    { id: SCREEN.approvals, component: ApprovalInboxScreen, titleKey: 'nav.approvals', icon: 'check-decagram', permissions: [P.FUND_VIEW, P.MOVEMENT_APPROVE], module: 'accounts', headerShown: false },
    { id: SCREEN.fundDetail, component: FundDetailScreen, titleKey: 'nav.approvals', icon: 'cash-multiple', permissions: [P.FUND_VIEW], module: 'accounts', headerShown: false },
    { id: SCREEN.movements, component: MovementListScreen, titleKey: 'nav.movements', icon: 'transfer', permissions: [P.MOVEMENT_VIEW], module: 'accounts', headerShown: false },
    { id: SCREEN.movementDetail, component: MovementDetailScreen, titleKey: 'nav.movements', icon: 'transfer', permissions: [P.MOVEMENT_VIEW], module: 'accounts', headerShown: false },
    { id: SCREEN.movementArrival, component: MovementArrivalScreen, titleKey: 'movement.confirmArrival', icon: 'camera', permissions: [P.MOVEMENT_ARRIVAL], presentation: 'fullScreenModal', module: 'accounts', headerShown: false },
    { id: SCREEN.gadar, component: GadarListScreen, titleKey: 'nav.gadar', icon: 'bridge', permissions: [P.GADAR_VIEW, P.GADAR_CREATE], module: 'accounts', headerShown: false },
    { id: SCREEN.gadarAdd, component: GadarAddScreen, titleKey: 'gadar.add', icon: 'bridge', permissions: [P.GADAR_CREATE], module: 'accounts', headerShown: false },
    // --- Module A4: history, profit, ledgers ---
    { id: SCREEN.vehicles, component: VehicleSearchScreen, titleKey: 'nav.vehicles', icon: 'truck', permissions: [P.VEHICLE_HISTORY, P.VEHICLE_WORK], module: 'accounts', headerShown: false },
    { id: SCREEN.vehicleHistory, component: VehicleHistoryScreen, titleKey: 'nav.vehicles', icon: 'truck', permissions: [P.VEHICLE_HISTORY, P.VEHICLE_WORK], module: 'accounts', headerShown: false },
    { id: SCREEN.customers, component: CustomerSearchScreen, titleKey: 'nav.customers', icon: 'account-group', permissions: [P.CUSTOMER_HISTORY], module: 'accounts', headerShown: false },
    { id: SCREEN.customerHistory, component: CustomerHistoryScreen, titleKey: 'nav.customers', icon: 'account', permissions: [P.CUSTOMER_HISTORY], module: 'accounts', headerShown: false },
    { id: SCREEN.finance, component: FinanceScreen, titleKey: 'nav.finance', icon: 'chart-line', permissions: [P.FINANCE_VIEW], module: 'accounts', headerShown: false },
    { id: SCREEN.ledger, component: LedgerScreen, titleKey: 'ledger.title', icon: 'book-open-variant', permissions: [P.FINANCE_AMOUNTS], module: 'accounts', headerShown: false },
    // --- Module A5: expenses, payslips, driver documents ---
    { id: SCREEN.expenses, component: ExpenseListScreen, titleKey: 'nav.expenses', icon: 'receipt-text', permissions: [P.EXPENSE_CREATE, P.EXPENSE_VIEW], module: 'accounts', headerShown: false },
    { id: SCREEN.expenseAdd, component: ExpenseAddScreen, titleKey: 'nav.addExpense', icon: 'receipt-text-plus', permissions: [P.EXPENSE_CREATE, P.EXPENSE_PROXY], module: 'accounts', headerShown: false },
    { id: SCREEN.expenseAnalysis, component: ExpenseAnalysisScreen, titleKey: 'spend.title', icon: 'chart-box', permissions: [P.EXPENSE_VIEW], module: 'accounts', headerShown: false },
    { id: SCREEN.liftAdd, component: LiftAddScreen, titleKey: 'lift.add', icon: 'crane', permissions: [P.LIFT_ADD], module: 'accounts', headerShown: false },
    { id: SCREEN.expenseTeam, component: ExpenseTeamScreen, titleKey: 'expense.team', icon: 'account-cash', permissions: [P.FINANCE_AMOUNTS], module: 'accounts', headerShown: false },
    { id: SCREEN.expenseTeamEmployee, component: ExpenseTeamEmployeeScreen, titleKey: 'expense.team', icon: 'account-cash', permissions: [P.FINANCE_AMOUNTS], module: 'accounts', headerShown: false },
    { id: SCREEN.payslips, component: PayslipListScreen, titleKey: 'nav.payslips', icon: 'file-document-outline', permissions: [P.PAYSLIP_VIEW], module: 'accounts', headerShown: false },
    { id: SCREEN.payslipDetail, component: PayslipDetailScreen, titleKey: 'nav.payslips', icon: 'file-document-outline', permissions: [P.PAYSLIP_VIEW], module: 'accounts', headerShown: false },
    { id: SCREEN.driverDocs, component: DriverDocsScreen, titleKey: 'nav.driverDocs', icon: 'card-account-details-outline', permissions: [P.DRIVER_DOCS], module: 'accounts', headerShown: false },
  ]);
}
