import { ID, ISODate, Paise, Photo } from './common';
import { Customer, Vendor } from './party';
import { Loan, EmiInstallment, ServiceRecord, Vehicle, VehicleDocument } from './vehicle';
import { FollowUpCall } from './billing';
import { LedgerKind } from './ledger';

/** Fields marked `?` + "(amount)" are absent from the response when the user lacks finance.amounts.view. */
export type VehicleSearchItem = Vehicle & {
  siteName?: string; customerName?: string; operatorName?: string; engineOn?: boolean; fuelPercent?: number;
};

export interface VehicleOverviewTab {
  from: ISODate; to: ISODate;
  kpis: { daysWorked: number; actualHours: number; overtimeHours: number; daysNoWork: number; income?: Paise; expense?: Paise; profit?: Paise; isLoss?: boolean };
  expiring: { type: string; expiryDate: ISODate; daysLeft: number }[];
  nextService: { dueAtHours: number; currentHours: number; remainingHours: number } | null;
  present: { siteName?: string; customerName?: string; since?: ISODate; operatorName?: string; operatorPhone?: string };
}

export interface VehicleSiteRow {
  siteId: ID; siteName: string; customerId: ID; customerName: string; workOrderNo?: string; from: ISODate; to: ISODate; daysWorked: number;
  allocatedHours: number; actualHours: number; overtimeHours: number; operatorName?: string; billed?: Paise; received?: Paise; pending?: Paise;
}
export interface VehicleSitesTab { total: number; page: number; pageSize: number; rows: VehicleSiteRow[]; customers: { id: ID; name: string }[]; sites: { id: ID; name: string }[] }
export interface SiteWorkLogRow { id: ID; date: ISODate; start: ISODate; end?: ISODate; actualHours?: number; overtimeHours?: number; startPhoto?: Photo; endPhoto?: Photo; remark?: string; outsideSite?: boolean }

export interface VehicleServiceTab {
  service: (Omit<ServiceRecord, 'amount'> & { amount?: Paise })[];
  documents: (Omit<VehicleDocument, 'amount'> & { amount?: Paise; daysLeft: number })[];
  loans: { loan: Omit<Loan, 'principal'> & { principal?: Paise }; emis: (Omit<EmiInstallment, 'amount' | 'principal' | 'interest'> & { amount?: Paise })[] }[];
}
export interface VehicleExpensesTab { months: { month: string; total?: Paise; items: { id: ID; date: ISODate; category: string; description: string; amount?: Paise }[] }[] }
export interface VehicleTrackingTab {
  last: { at: ISODate; lat: number; lng: number; engineOn: boolean; fuelPercent: number } | null;
  eways: { id: ID; ewayBillNo: string; validUntil?: ISODate; fromPlace: string; toPlace: string; arrived: boolean }[];
  alerts: { id: ID; type: string; at: ISODate; status: string; reason?: string; remark?: string }[];
}
export interface VehiclePnLDetail {
  from: ISODate; to: ISODate; income: Paise; expense: Paise; profit: Paise; isLoss: boolean;
  incomeRows: { category: string; amount: Paise }[]; expenseRows: { category: string; amount: Paise }[];
  months: { month: string; income: Paise; expense: Paise; profit: Paise; isLoss: boolean }[];
}

export type CustomerSearchItem = Customer & { runningSites: number; overdue: boolean; lastCallRemark: string | null; totalPending?: Paise };
export interface CustomerSummaryTab {
  customer: Customer; sitesRunning: number; totals?: { billed: Paise; received: Paise; retention: Paise; tds: Paise; pending: Paise };
}
export interface CustomerSiteVehicle {
  vehicleId: ID; name: string; type: string; from: ISODate; to: ISODate; days: number; actualHours: number; overtimeHours: number; operatorName?: string;
  rateType?: string; rate?: Paise; billed?: Paise;
}
export interface CustomerSiteNode {
  siteId: ID; name: string; status: string; vehicles: CustomerSiteVehicle[]; totals?: { billed: Paise; received: Paise; pending: Paise };
  gadar: { id: ID; date: ISODate; count: number; days: number; tons: number }[];
}
export interface CustomerSitesTab { running: CustomerSiteNode[]; completed: CustomerSiteNode[] }
export interface CustomerVehiclesTab { rows: (CustomerSiteVehicle & { siteName: string })[] }
export type CustomerDocKind = 'QUOTATION' | 'WORK_ORDER' | 'BILL' | 'CREDIT_NOTE' | 'DEBIT_NOTE';
export interface CustomerBillsTab {
  rows: { id: ID; kind: CustomerDocKind; number: string; date: ISODate; siteName: string; status: string; amount?: Paise }[];
  perSite: { siteId: ID; siteName: string; billed?: Paise; pending?: Paise }[];
}
export interface CustomerCallsTab { calls: (FollowUpCall & { byName: string; missed: boolean })[] }

export interface FinanceBreakdown {
  income: { hire: Paise; productSales: Paise; vehicleSaleProfit: Paise };
  expense: { vehicle: Paise; productCost: Paise; officeSalary: Paise; rent: Paise; other: Paise };
}
export interface FinanceCompare { from: string; to: string; income: Paise; expense: Paise; profit: Paise; deltaPct: number | null }
export interface FinanceDashboard {
  month: string; from: string; to: string; income: Paise; expense: Paise; profit: Paise; vehicleProfit: Paise; pendingReceivable: Paise;
  breakdown: FinanceBreakdown; compare: { prevMonth: FinanceCompare; lastYear: FinanceCompare };
}
export interface PnLNamedRow { siteId?: ID; customerId?: ID; siteName?: string; customerName?: string; profit: Paise; isLoss: boolean }

export interface LedgerInfo { id: string; kind: LedgerKind; name: string; balance: Paise; side: 'Dr' | 'Cr' | ''; count: number }
export interface LedgerStatement {
  ledger: { id: string; kind: LedgerKind; name: string }; opening: Paise; closing: Paise;
  rows: { id: ID; date: ISODate; voucherNo: string; description: string; category?: string; debit: Paise; credit: Paise; balance: Paise; side: 'Dr' | 'Cr' | '' }[];
  totals: { debit: Paise; credit: Paise };
}
export type { Vendor };
