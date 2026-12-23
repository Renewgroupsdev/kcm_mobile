import {
  Account, AppConfig, AppNotification, Attendance, StaffLeave, Bill, Branch, Company, Customer, DailyTrackingSummary, DashboardWidget, DieselBill,
  DieselIssue, EmiInstallment, Employee, Expense, ExpenseAdvance, FollowUpCall, FormSchema, FundRequest, Gadar, GadarErection,
  GatePass, GoodsReceipt, Item, LedgerEntry, Loan, LostItemRecord, MachineryMovement, NavigationItem, Payslip, ProjectSite,
  PurchaseOrder, PurchaseRequest, Receipt, RepairRecord, ServiceRecord, StockIssue, StockLot, StockReturn, StockTransfer,
  Store, TrackingAlert, TrackingReading, User, Vehicle, VehicleDocument, Vendor, WorkAssignment, WorkLog, WorkOrder,
  WorkflowDefinition, PushDevice, VehicleLift,
} from '@/domain/models';

/** Name -> entity type for every mock collection. */
export interface CollectionMap {
  users: User; accounts: Account; employees: Employee; companies: Company; branches: Branch; stores: Store; sites: ProjectSite;
  customers: Customer; vendors: Vendor; vehicles: Vehicle; vehicleDocs: VehicleDocument; serviceRecords: ServiceRecord;
  loans: Loan; emis: EmiInstallment; workOrders: WorkOrder; assignments: WorkAssignment; workLogs: WorkLog;
  gadars: Gadar; gadarErections: GadarErection; bills: Bill; receipts: Receipt; calls: FollowUpCall; funds: FundRequest;
  movements: MachineryMovement; advances: ExpenseAdvance; expenses: Expense; payslips: Payslip; items: Item; lots: StockLot;
  purchaseRequests: PurchaseRequest; purchaseOrders: PurchaseOrder; grns: GoodsReceipt; issues: StockIssue; returns: StockReturn;
  transfers: StockTransfer; gatePasses: GatePass; repairs: RepairRecord; lostItems: LostItemRecord; dieselIssues: DieselIssue;
  readings: TrackingReading; dailySummaries: DailyTrackingSummary; alerts: TrackingAlert; dieselBills: DieselBill;
  attendance: Attendance; leaves: StaffLeave; lifts: VehicleLift; notifications: AppNotification; devices: PushDevice; ledger: LedgerEntry; forms: FormSchema & { id: string };
  navigation: NavigationItem; widgets: DashboardWidget; workflows: WorkflowDefinition;
  config: AppConfig & { id: string }; masters: { id: string; type: string; items: { value: string; labelKey: string }[] };
}

export type CollectionName = keyof CollectionMap;

/** Collections that can never be updated or deleted (sensor data). */
export const IMMUTABLE: CollectionName[] = ['readings'];

export const COLLECTION_NAMES: CollectionName[] = [
  'users', 'accounts', 'employees', 'companies', 'branches', 'stores', 'sites', 'customers', 'vendors', 'vehicles', 'vehicleDocs',
  'serviceRecords', 'loans', 'emis', 'workOrders', 'assignments', 'workLogs', 'gadars', 'gadarErections', 'bills', 'receipts',
  'calls', 'funds', 'movements', 'advances', 'expenses', 'payslips', 'items', 'lots', 'purchaseRequests', 'purchaseOrders', 'grns',
  'issues', 'returns', 'transfers', 'gatePasses', 'repairs', 'lostItems', 'dieselIssues', 'readings', 'dailySummaries', 'alerts',
  'dieselBills', 'attendance', 'leaves', 'lifts', 'notifications', 'devices', 'ledger', 'forms', 'navigation', 'widgets', 'workflows', 'config', 'masters',
];
