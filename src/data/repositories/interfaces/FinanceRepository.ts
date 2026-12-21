import { FinanceSummary, LedgerRow, VehiclePnLRow } from '@/domain/models/views';
import { FinanceDashboard, LedgerInfo, LedgerStatement, PnLNamedRow, VehiclePnLDetail } from '@/domain/models/history';

export interface DateRange { from: string; to: string }

/** All methods need finance.amounts.view (403 otherwise). */
export interface FinanceRepository {
  summary(month?: string): Promise<FinanceSummary>;
  vehiclePnL(month?: string): Promise<VehiclePnLRow[]>;
  ledger(partyId: string): Promise<LedgerRow[]>;
  /** Profit dashboard for a month or any two dates, with comparisons and the doc 4.6 breakdown. */
  dashboard(range: DateRange): Promise<FinanceDashboard>;
  /** Every (non-sold) vehicle's P&L in the range, including those with no income. */
  vehiclesPnL(range: DateRange): Promise<VehiclePnLRow[]>;
  sitePnL(range: DateRange): Promise<PnLNamedRow[]>;
  customerPnL(range: DateRange): Promise<PnLNamedRow[]>;
  vehiclePnLDetail(id: string, range: DateRange): Promise<VehiclePnLDetail>;
  ledgers(type?: string): Promise<LedgerInfo[]>;
  ledgerStatement(id: string, range?: Partial<DateRange>): Promise<LedgerStatement>;
}
