import { BillBalance } from '@/domain/rules/billing';
import { AlertGroup, FuelBillCheck, MapStatus, Stop } from '../rules/telemetry';
import {
  AlertStatus, AlertType, AppNotification, ApprovalStep, Bill, CallResult, DailyTrackingSummary, DieselBill, EngineSpan, FollowUpCall, FundRequest,
  GadarErection, GatePass, Item, LedgerEntry, MachineryMovement, Payslip, ProjectSite, PurchaseOrder, PurchaseRequest, Receipt, ServiceRecord, StockLot,
  StockTransfer, TrackingAlert, TrackingReading, User, Vehicle, VehicleDocument, WorkAssignment, WorkLog, WorkOrder, Customer, Employee, ISODate,
 Paise, MovementStatus, GeoPoint, Expense, ExpenseAdvance, Photo,
} from '.';

/** Read models returned by repositories (domain models + joined display data). */
export interface LoginResult { token: string; user: User; /** Session end (12 h after login). */ expiresAt: string }
export interface SelectOption { value: string; label?: string; labelKey?: string; /** Extra data, e.g. { tankCapacityL } for vehicles. */ meta?: Record<string, number | string> }

export interface InCharge { name: string; phone: string }
export type AssignmentView = WorkAssignment & {
  vehicle?: Vehicle; site?: ProjectSite; customerName?: string; sundayPolicy?: 'CHARGED' | 'COMPLIMENTARY';
  /** Existing work log of this assignment (null before START). */
  log: WorkLog | null; inCharge: InCharge | null;
};
export type AssignmentDetail = AssignmentView & { workOrder?: WorkOrder; engineHours?: number | null };

export interface CallListItem {
  customerId: string; customerName: string; phone: string; contactPerson?: string; siteName: string;
  /** Total pending (due now + retention). */
  balance: Paise;
  /** Overdue amount payable now. Retention and TDS are shown separately. */
  dueNow: Paise; retention: Paise; tds: Paise; totalPending: Paise;
  overdueDays: number; billCount: number;
  lastRemark?: string; lastResult?: CallResult; lastCallAt?: ISODate; promisedDate?: ISODate; promisedAmount?: Paise; promiseMissed: boolean; callbackAt?: ISODate;
  calledToday: boolean; saidPaid: boolean;
}
export type CallbackItem = FollowUpCall & { customerName: string; phone: string; pending: Paise };
export interface DueReminder {
  id: string; kind: 'EMI' | 'DOC' | 'TAX' | 'EWAY'; vehicleId?: string; vehicleName?: string; title: string; dueDate: ISODate; daysLeft: number; amount?: Paise;
  status?: 'DUE' | 'OVERDUE' | 'PAID' | 'EXPIRED'; /** TAX only: pay between these dates. */ window?: { from: ISODate; to: ISODate }; fileUri?: string;
}
export interface CustomerFollowUp {
  customer: Customer; balance: { dueNow: Paise; retention: Paise; tds: Paise; totalPending: Paise }; saidPaid: boolean;
  bills: (Bill & { siteName: string; balance: BillBalance; overdueDays: number; partPaid: boolean })[];
  calls: (FollowUpCall & { byName: string; missed: boolean })[];
  sites: { siteId: string; siteName: string; billed: Paise; received: Paise; pending: Paise }[];
}
export type BillView = Bill & { balance: BillBalance; overdueDays: number; receipts: Receipt[] };

export type FundRequestView = FundRequest & { siteName: string; requesterName: string; step: ApprovalStep | null; canApprove: boolean; mismatch: { stored: Paise; calculated: Paise } | null };
export type MovementView = MachineryMovement & {
  vehicleName: string; regNo: string; chassisNo: string; vehicleType: string; status: MovementStatus; siteName?: string; customerName?: string; destBoundary?: GeoPoint[];
  /** First tracker reading inside the destination boundary (GPS arrival), if any. */ gpsReachedAt?: ISODate;
  canApprove: boolean; canConfirmArrival: boolean;
};
export type GadarErectionView = GadarErection & { siteName: string; vehicleName: string; number: string; canEdit: boolean };
export interface GadarSummary { total: number; atStore: number; perSite: { siteId: string; siteName: string; count: number }[] }
export type ApprovalKind = 'FUND' | 'MACHINERY' | 'PURCHASE' | 'TRANSFER';
export type ApprovalSegment = 'PENDING' | 'DECIDED' | 'ALL';
/** One row of the generic approval inbox (any entity type). */
export interface ApprovalItem {
  kind: ApprovalKind; id: string; number: string; date: ISODate; siteName: string; department?: string; priority: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  total: Paise; status: string; requestedByName: string; stages: { labelKey: string; state: 'approved' | 'current' | 'pending' | 'rejected' }[];
  canApprove: boolean; waitingSince: ISODate; decidedByMe: boolean;
}

export type VehicleListItem = Vehicle & { siteName?: string; customerName?: string };
export interface VehicleHistory {
  vehicle: Vehicle; currentSite: ProjectSite | null; currentCustomer: Customer | null; operator: string | null;
  pastSites: { siteId: string; siteName: string; from: ISODate; to: ISODate; hours: number; photos: number }[];
  service: ServiceRecord[]; documents: VehicleDocument[];
  tracking: { lastReadingAt: ISODate; lat: number; lng: number; engineOn: boolean; fuelLevel: number; summary: DailyTrackingSummary | null } | null;
  alerts: { id: string; type: AlertType; at: ISODate; status: AlertStatus; reason?: string; remark?: string }[];
  /** Present only for users with finance.amounts.view. */
  finance?: { month: string; purchasePrice: Paise; income: Paise; expense: Paise; profit: Paise; isLoss: boolean };
}
export interface CustomerHistory {
  customer: Customer; sites: (ProjectSite & { vehicles: { id: string; name: string }[] })[]; calls: FollowUpCall[]; lastCallRemark: string | null;
  /** Present only for users with finance.amounts.view. */
  pendingAmount?: Paise; bills?: (Bill & { balance: BillBalance })[];
}

export interface FinanceSummary { month: string; income: Paise; expense: Paise; vehicleProfit: Paise; profit: Paise; pendingReceivable: Paise }
export interface VehiclePnLRow { vehicleId: string; vehicleName: string; month: string; income: Paise; expense: Paise; profit: Paise; isLoss: boolean }
export type LedgerRow = LedgerEntry & { balance: Paise };

/** balance = given (received) - spent (own) - staffGiven (entered for staff, paid from this person's hand). */
export interface ExpenseBalance { given: Paise; spent: Paise; staffGiven: Paise; balance: Paise; monthSpent: Paise; monthlyLimit: Paise; mode: 'LIMIT' | 'ALLOWANCE'; overLimit: boolean }
export interface AdvanceGiver { id: string; name: string; designation: string }
export type AdvanceView = ExpenseAdvance & { givenByName: string };
export interface TeamExpenseRow extends ExpenseBalance { employeeId: string; name: string; designation: string }
export interface TeamEmployeeExpenses { employee: Employee; balance: ExpenseBalance; expenses: Expense[]; advances: ExpenseAdvance[] }
export type PayslipDetail = Payslip & { employee: Employee | null };
export type VehicleDocView = VehicleDocument & { vehicleName: string; regNo?: string; daysLeft: number };

export type ItemView = Item & { totalStock: number; /** In the stores of my scope. */ available: number; idleDays: number | null };
export interface StockByStore { storeId: string; storeName: string; qty: number; inScope: boolean; lots: StockLot[] }
export interface ItemHistoryEvent { type: 'GRN' | 'ISSUE' | 'RETURN' | 'TRANSFER' | 'REPAIR' | 'LOST'; date: ISODate; ref: string; qty: number; detail?: string; by?: string; where?: string }
export interface HoldingView { itemId: string; itemName: string; target: { type: 'EMPLOYEE' | 'VEHICLE' | 'SITE'; id: string }; targetName: string; qty: number; since: ISODate; serialNo?: string; returnable: boolean; expectedReturnDate?: ISODate }
export interface ItemLookup { item: Item; stock: StockByStore[]; history: ItemHistoryEvent[]; inTransit: number; holders: HoldingView[] }
export type PurchaseRequestView = PurchaseRequest & { itemName: string };
export type PurchaseOrderView = PurchaseOrder & { vendorName: string };
export type PurchaseOrderDetail = Omit<PurchaseOrder, 'lines'> & { vendorName: string; lines: (PurchaseOrder['lines'][number] & { item: Item | null; pendingQty: number })[] };
export type TransferView = Omit<StockTransfer, 'lines'> & {
  fromStoreName: string; toStoreName: string; lines: (StockTransfer['lines'][number] & { itemName: string; hsn: string; unit: string; rate: Paise })[]; gatePass: GatePass | null; returnOverdue: boolean;
  requestedByName: string; approvedByName?: string;
};
export interface ReturnableView {
  kind: 'HOLDING' | 'TRANSFER'; id: string; itemId: string; itemName: string; qty: number; holder: string; expectedDate: ISODate; daysOverdue: number; phone?: string;
}
export type RepairView = import('./inventory').RepairRecord & { itemName: string; vendorName?: string; reportedByName?: string; approvedByName?: string };
export type GatePassView = GatePass & { expired: boolean; transfer: TransferView };

export interface FleetItem {
  vehicleId: string; name: string; regNo?: string; type: string; tankCapacityL: number; lat: number | null; lng: number | null; lastReadingAt: ISODate | null;
  engineOn: boolean; speed: number; status: 'ONLINE' | 'NO_SIGNAL' | 'NO_DEVICE'; engineHoursToday: number; engineSpans: EngineSpan[];
  fuelLevel: number; fuelPercent: number; fuelFilledToday: number; fuelUsedToday: number; litresPerHour: number;
  fuelStartToday: number; siteId?: string; siteName?: string; customerName?: string; operatorName?: string; operatorPhone?: string;
  hasOpenAlert: boolean; mapStatus: MapStatus; arrivalAt?: ISODate; insideSite?: boolean;
  allocatedHours: number; /** Engine hours above the allocated hours (to check). */ extraHours: number; lastEngineOff: ISODate | null; billCheck?: FuelBillCheck;
}
export interface MapPlace { id: string; name: string; kind: 'STORE' | 'BRANCH' | 'WORKSHOP'; lat: number; lng: number }
export interface MapSite { id: string; name: string; center: GeoPoint; boundary: GeoPoint[] }
export interface MapLayers { sites: MapSite[]; places: MapPlace[] }
export interface FleetFilters { search?: string; siteId?: string; status?: MapStatus }
export interface AlertFilters { status?: AlertStatus; type?: AlertType; group?: AlertGroup; siteId?: string }
export interface DayHistory {
  summary: DailyTrackingSummary; readings: TrackingReading[]; alerts: TrackingAlert[];
  stops: Stop[]; workPhotos: Photo[]; siteName?: string; /** Cranes / Poclains: engine hours matter more than distance. */ highlightHours: boolean;
  allocatedHours: number; extraHours: number; fills: { ts: ISODate; litres: number }[];
}
export type AlertView = TrackingAlert & { vehicleName: string; siteName?: string | null };
export type AlertDetail = AlertView & { regNo?: string; operatorPhone: string | null; siteName: string | null; operatorName: string | null; before?: number; after?: number; allocatedWindow?: { start: ISODate; end: ISODate } };
export interface DieselBillResult { bill: DieselBill; difference: number }
export type NotificationView = AppNotification;

