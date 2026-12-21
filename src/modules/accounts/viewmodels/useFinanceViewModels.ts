import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { navigateTo, SCREEN, useAppNavigation } from '@/core/navigation';
import { printToPdf } from '@/core/services/files';
import { shareFile } from '@/core/services/share';
import { toast } from '@/core/ui/toastStore';
import { formatDate } from '@/core/utils/date';
import { formatINR } from '@/core/utils/money';
import { useCustomerPnL, useFinanceDashboard, useLedgers, useLedgerStatement, useSitePnL, useVehiclesPnL } from '@/data/queries';
import { LedgerStatement } from '@/domain/models/history';
import { DateRange, htmlTable, monthShift, periodRange } from '../services/periods';

export type DrillKind = 'income' | 'expense';

/** Profit dashboard: month picker (or any two dates), comparison, breakdown, rankings, drill-down to ledgers. */
export function useFinanceDashboardViewModel() {
  const nav = useAppNavigation();
  const [range, setRange] = useState<DateRange>(() => periodRange('LAST_MONTH'));
  const [custom, setCustom] = useState(false);
  const dash = useFinanceDashboard(range);
  const vehicles = useVehiclesPnL(range);
  const sites = useSitePnL(range);
  const customers = useCustomerPnL(range);
  const ranked = useMemo(() => [...(vehicles.data ?? [])].filter(v => v.income || v.expense).sort((a, b) => b.profit - a.profit), [vehicles.data]);
  const noIncome = useMemo(() => (vehicles.data ?? []).filter(v => v.income === 0), [vehicles.data]);
  return {
    range, custom, setCustom, setRange, prev: () => setRange(r => monthShift(r, -1)), next: () => setRange(r => monthShift(r, 1)),
    data: dash.data, ranked, noIncome, sites: sites.data ?? [], customers: customers.data ?? [],
    loading: dash.isLoading, error: dash.isError, refreshing: dash.isRefetching,
    refetch: useCallback(() => { dash.refetch(); vehicles.refetch(); sites.refetch(); customers.refetch(); }, [dash, vehicles, sites, customers]),
    /** Total -> its ledger. */
    openLedger: useCallback((type: string) => navigateTo(SCREEN.ledger, { type, from: range.from, to: range.to }), [range]),
    openVehicle: useCallback((id: string) => navigateTo(SCREEN.vehicleHistory, { id, tab: 'finance' }), []),
    openLedgers: useCallback(() => navigateTo(SCREEN.ledger), []), goBack: nav.goBack,
  };
}

const TYPES = ['CUSTOMER', 'VENDOR', 'INCOME', 'EXPENSE', 'LOAN', 'BANK', 'CASH', 'GST', 'TDS', 'RETENTION'] as const;

/** Ledger viewer: pick a ledger, date range, rows with running balance (Dr/Cr), voucher detail, PDF share. */
export function useLedgerViewModel(params?: { id?: string; type?: string; from?: string; to?: string }) {
  const { t } = useTranslation();
  const nav = useAppNavigation();
  const [type, setType] = useState<string | undefined>(params?.type);
  const [id, setId] = useState<string | undefined>(params?.id);
  const [from, setFrom] = useState<string | undefined>(params?.from);
  const [to, setTo] = useState<string | undefined>(params?.to);
  const [voucher, setVoucher] = useState<LedgerStatement['rows'][number] | null>(null);
  const list = useLedgers(type);
  const st = useLedgerStatement(id ?? '', { from, to });
  const sharePdf = useCallback(async () => {
    const d = st.data;
    if (!d) {
      return;
    }
    try {
      const rows = [[t('ledger.opening'), '', '', '', `${formatINR(Math.abs(d.opening))} ${d.opening >= 0 ? 'Dr' : 'Cr'}`], ...d.rows.map(r => [formatDate(r.date), r.voucherNo, r.description, `${formatINR(r.debit)} / ${formatINR(r.credit)}`, `${formatINR(Math.abs(r.balance))} ${r.side}`])];
      const path = await printToPdf(htmlTable(d.ledger.name, [t('ledger.date'), t('ledger.voucher'), t('ledger.particulars'), t('ledger.drcr'), t('ledger.balance')], rows, `${t('ledger.closing')}: ${formatINR(Math.abs(d.closing))} ${d.closing >= 0 ? 'Dr' : 'Cr'}`), `ledger-${d.ledger.name}`);
      await shareFile(path, 'application/pdf', d.ledger.name);
    } catch {
      toast.error(t('error.unknown'));
    }
  }, [st.data, t]);
  return {
    types: TYPES, type, setType, ledgers: list.data ?? [], listLoading: list.isLoading, id, pick: setId, back: () => setId(undefined),
    from, to, setFrom, setTo, statement: st.data, loading: st.isLoading, error: st.isError, refetch: st.refetch, voucher, openVoucher: setVoucher, closeVoucher: () => setVoucher(null), sharePdf, goBack: nav.goBack,
  };
}
