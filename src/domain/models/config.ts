import { Paise } from './common';
import { Role } from './user';

export interface AppConfig {
  overtime: { divisorDays: number; divisorHours: number };
  eway: { minLimitPaise: Paise; machinerySpecialLimitPaise: Paise };
  expense: { monthlyLimitPaise: Paise; mode: 'LIMIT' | 'ALLOWANCE'; /** Categories whose bill photo is optional below `noBillBelowPaise`. */ noBillCategories: string[]; noBillBelowPaise: Paise; /** false = the bill photo is optional for every expense. */ billMandatory: boolean };
  taxReminder: { periodDays: number; fromDay: number; toDay: number };
  renewalLeadDays: number; emiLeadDays: number; gatePassValidityHours: number; monthCloseDay: number;
  fuel: { dropAlertLitres: number; lowFuelPercent: number; billToleranceLitres: number };
  tracking: { noSignalMinutes: number };
  /** No non-critical notifications between start and end (IST, HH:mm). */
  notifications: { quietStart: string; quietEnd: string; /** Local scheduler providers on/off (off once the server sends pushes). */ localReminders: boolean };
  /** Who gets an alert notification, per alert type (DEFAULT = any other type). MD + the site in-charge of the alert's site. */
  alertRecipients: Partial<Record<string, Role[]>>;
  fundWorkflow: { stage: number; role: Role }[];
  /** Front Office: which roles it marks attendance / enters expenses for. */
  frontOffice: { staffRoles: Role[]; /** Roles that can be assigned to a vehicle job. */ assignRoles: Role[] };
  /** Work-log photo proof must be live: gallery upload not allowed unless this is true. */
  worklog: { allowGallery: boolean };
  inventory: { lowStockQty: number; idleDays: number; grnChecklist: string[] };
  languages: string[]; callListHourLocal: string;
  workflows: WorkflowDefinition[];
  /** Next service is due this many engine hours after the last one. */ serviceIntervalHours: number;
  /** E-way reminder: hours before validity end. */ ewayReminderHours: number;
}
/** One navigation entry. TAB = bottom tab, MENU = section in More, QUICK = home quick action. Filtered by roles (any) AND permissions (all). */
export interface NavigationItem {
  id: string; screenId: string; labelKey: string; icon: string; placement: 'TAB' | 'MENU' | 'QUICK'; order: number; permissions: string[];
  roles?: Role[]; sectionKey?: string; badgeSource?: string;
}
export type WidgetType = 'KPI' | 'LIST' | 'CHART' | 'SHORTCUTS' | 'ALERT_STRIP' | 'TODAY_WORK' | 'REPORT' | 'OVERVIEW' | 'VEHICLE_WORK';
/** Dashboard widget. dataSource is resolved by the app's widget data registry. */
export interface DashboardWidget {
  id: string; type: WidgetType; titleKey: string; dataSource: string; size: 'full' | 'half'; order: number; permissions: string[]; roles?: Role[];
  config?: Record<string, unknown>;
}
export interface WorkflowStageDef { stage: number; role: Role; permission: string; labelKey: string }
/** Approval workflow: ONE approval UI works for any entity type through this config. */
export interface WorkflowDefinition { id: string; stages: WorkflowStageDef[]; rejectBehaviour: 'RETURN_TO_REQUESTER' | 'CLOSE'; remarkRequiredOn: ('APPROVE' | 'REJECT')[] }
