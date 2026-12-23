import { registry, SCREEN } from '@/core/navigation';
import { P } from '@/core/permissions/permissions';
import { StaffAttendanceDetailScreen, StaffAttendanceScreen, StaffEmployeesScreen, WorkAssignmentsScreen, WorkAssignScreen } from './screens';

export * from './screens';

/** Front Office: staff attendance. Expenses on staff's behalf reuse the accounts expense screens (proxy mode). */
export function registerFrontOfficeScreens(): void {
  registry.registerMany([
    { id: SCREEN.staffAttendance, component: StaffAttendanceScreen, titleKey: 'nav.staffAttendance', icon: 'account-clock', permissions: [P.ATTENDANCE_VIEW], module: 'frontoffice', headerShown: false },
    { id: SCREEN.staffEmployees, component: StaffEmployeesScreen, titleKey: 'nav.employees', icon: 'account-group', permissions: [P.EXPENSE_PROXY], module: 'frontoffice', headerShown: false },
    { id: SCREEN.workAssignments, component: WorkAssignmentsScreen, titleKey: 'nav.assigned', icon: 'clipboard-text-clock', permissions: [P.WORK_ASSIGN], module: 'frontoffice', headerShown: false },
    { id: SCREEN.workAssign, component: WorkAssignScreen, titleKey: 'nav.assign', icon: 'clipboard-plus', permissions: [P.WORK_ASSIGN], module: 'frontoffice', headerShown: false },
    { id: SCREEN.staffAttendanceDetail, component: StaffAttendanceDetailScreen, titleKey: 'nav.staffAttendance', icon: 'calendar-account', permissions: [P.ATTENDANCE_VIEW], module: 'frontoffice', headerShown: false },
  ]);
}
