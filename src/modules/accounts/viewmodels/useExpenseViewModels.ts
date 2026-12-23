import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';
import { FormValues } from '@/components/dynamic-form/types';
import { ApiError } from '@/core/api';
import { navigateTo, SCREEN, useAppNavigation } from '@/core/navigation';
import { usePermission } from '@/core/permissions';
import { P } from '@/core/permissions/permissions';
import { hapticSuccess } from '@/core/services/camera';
import { useSessionStore } from '@/core/session';
import { toast } from '@/core/ui/toastStore';
import { istDate } from '@/core/utils/date';
import {
  useAddExpense, useAddProxyExpense, useAppConfigQuery, useDeleteExpense, useExpenseBalance, useFormSchema, useMyAdvances, useOptionsLoader, useMyExpenses, useProxyExpenses, useStaffRoster, useTeamEmployeeExpenses, useTeamExpenses, useUpdateExpense,
} from '@/data/queries';
import { Expense } from '@/domain/models';
import { billRequired, crossesLimit, isFutureDate, isPeriodClosed, limitTone, limitUsage } from '@/domain/rules';

export type ExpenseSegment = 'spent' | 'received';
const thisMonth = (): string => istDate().slice(0, 7);
const shiftMonth = (m: string, n: number): string => dayjs(`${m}-01`).add(n, 'month').format('YYYY-MM');

/** Month switch shared by the expense screens. Cannot go past the current month. */
export function useMonth() {
  const [month, setMonth] = useState(thisMonth);
  return { month, prev: () => setMonth(m => shiftMonth(m, -1)), next: () => setMonth(m => (m < thisMonth() ? shiftMonth(m, 1) : m)), isCurrent: month >= thisMonth() };
}

export interface DayGroup { date: string; items: Expense[]; total: number }

/** Own entry, still SUBMITTED and created today -> may be edited / deleted. */
export const canEditExpense = (e: Expense): boolean => e.status === 'SUBMITTED' && !e.id.startsWith('tmp-') && istDate(e.createdAt) === istDate();

/** Front office has two separate flows on the same screens: its own expenses (default) and expenses entered for staff (`forStaff`). */
export function useProxyMode(forStaff?: boolean): boolean {
  const canProxy = usePermission(P.EXPENSE_PROXY);
  return canProxy && !!forStaff;
}

/** accounts.expense.list - balance card, limit bar, spent entries grouped by day, received advances. */
export function useExpenseListViewModel(start: { staff?: boolean; employeeId?: string } = {}) {
  const { employeeId } = start;
  const canStaff = usePermission(P.EXPENSE_PROXY);
  const [staffView, setStaffView] = useState(!!start.staff || !!employeeId);
  const m = useMonth();
  const [segment, setSegment] = useState<ExpenseSegment>('spent');
  const [toDelete, setToDelete] = useState<Expense | null>(null);
  const proxy = useProxyMode(staffView);
  const own = useMyExpenses(m.month);
  const entered = useProxyExpenses({ month: m.month, employeeId }, proxy);
  const list = proxy ? entered : own;
  const bal = useExpenseBalance(m.month);
  const adv = useMyAdvances(m.month);
  const del = useDeleteExpense();
  const { t } = useTranslation();

  const groups = useMemo<DayGroup[]>(() => {
    const map = new Map<string, Expense[]>();
    (list.data ?? []).forEach(e => { const k = istDate(e.date); map.set(k, [...(map.get(k) ?? []), e]); });
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0])).map(([date, items]) => ({ date, items, total: items.filter(i => i.status !== 'REJECTED').reduce((s, i) => s + i.amount, 0) }));
  }, [list.data]);
  const usage = bal.data ? limitUsage(bal.data.monthSpent, bal.data.monthlyLimit) : 0;

  return {
    ...m, proxy, canStaff, staffView, setStaffView, segment, setSegment,
    /** One tab strip: spent | received | (front office) for staff. */
    tab: (staffView && canStaff ? 'staff' : segment) as ExpenseSegment | 'staff',
    setTab: (k: string) => { setStaffView(k === 'staff'); if (k !== 'staff') { setSegment(k as ExpenseSegment); } }, groups, advances: adv.data ?? [], balance: bal.data, usage, tone: limitTone(usage),
    loading: list.isLoading || bal.isLoading, error: list.isError || bal.isError, refreshing: list.isRefetching,
    refetch: useCallback(() => { list.refetch(); bal.refetch(); adv.refetch(); }, [list, bal, adv]),
    add: useCallback(() => navigateTo(SCREEN.expenseAdd, proxy ? { staff: true, employeeId } : undefined), [proxy, employeeId]), edit: useCallback((id: string) => navigateTo(SCREEN.expenseAdd, { id }), []),
    toDelete, askDelete: setToDelete, cancelDelete: () => setToDelete(null), deleting: del.isPending,
    confirmDelete: useCallback(async () => {
      if (!toDelete) {
        return;
      }
      try {
        await del.mutateAsync(toDelete.id);
        toast.success(t('expense.deleted'));
      } catch (e) {
        toast.error(e instanceof ApiError ? t(e.messageKey) : t('error.unknown'));
      }
      setToDelete(null);
    }, [toDelete, del, t]),
  };
}

/** accounts.expense.add - server-driven 'expense' form; rules are checked before sending, the server checks again. */
export function useExpenseAddViewModel(editId?: string, forStaff?: boolean, forEmployeeId?: string) {
  const { t } = useTranslation();
  const nav = useAppNavigation();
  const schema = useFormSchema('expense');
  const cfg = useAppConfigQuery();
  const bal = useExpenseBalance();
  const list = useMyExpenses();
  const canStaff = usePermission(P.EXPENSE_PROXY);
  /** 'me' = own expense; a staff id = entered for that person; '' = staff flow, nobody picked yet. */
  const [who, setWho] = useState(forEmployeeId ?? (forStaff ? '' : 'me'));
  const proxy = canStaff && who !== 'me' && !editId;
  const staff = useStaffRoster({}, canStaff && !editId);
  const proxyAdd = useAddProxyExpense();
  const employeeId = who;
  const staffOptions = useMemo(() => (staff.data?.rows ?? []).map(r => ({ value: r.employeeId, label: `${r.name} - ${t(`role.${r.role}`)}` })), [staff.data, t]);
  const add = useAddExpense();
  const update = useUpdateExpense();
  const permissions = useSessionStore(s => s.user?.permissions ?? []);
  const loadOptions = useOptionsLoader();
  const [error, setError] = useState<string | null>(null);
  const [needBill, setNeedBill] = useState(false);
  const editing = editId ? list.data?.find(e => e.id === editId) : undefined;

  const submit = useCallback(async (v: FormValues) => {
    setError(null);
    setNeedBill(false);
    const c = cfg.data;
    const input = {
      date: String(v.date), category: String(v.category), categoryOther: String(v.category) === 'OTHER' && v.categoryOther ? String(v.categoryOther).trim() : undefined, amount: Number(v.amount), billPhoto: v.billPhoto as never, remark: v.remark ? String(v.remark) : undefined,
      vehicleId: v.vehicleId ? String(v.vehicleId) : undefined, siteId: v.siteId ? String(v.siteId) : undefined,
    };
    const today = istDate();
    if (isFutureDate(istDate(input.date), today)) {
      return setError(t('error.futureDate'));
    }
    if (c && isPeriodClosed(istDate(input.date), today, c.monthCloseDay)) {
      return setError(t('error.periodClosed'));
    }
    if (c && !input.billPhoto && billRequired(c.expense, input.category, input.amount)) {
      setNeedBill(true);
      return setError(t('expense.billRequired'));
    }
    if (proxy && !employeeId) {
      return setError(t('expense.pickStaff'));
    }
    try {
      if (proxy) {
        await proxyAdd.mutateAsync({ employeeId, ...input });
        hapticSuccess();
        toast.success(t('expense.savedFor', { name: staffOptions.find(o => o.value === employeeId)?.label.split(' - ')[0] ?? '' }));
        return nav.goBack();
      }
      const crossing = !canStaff && !!c && !!bal.data && !editId && crossesLimit(c.expense, bal.data.monthSpent, input.amount);
      const r = editId ? await update.mutateAsync({ id: editId, input }) : await add.mutateAsync(input);
      hapticSuccess();
      toast.success(!editId && 'queued' in r && r.queued ? t('expense.queued') : t('expense.saved'));
      if (crossing && c) {
        toast.info(t('expense.limitCrossed', { limit: c.expense.monthlyLimitPaise / 100 }));
      }
      nav.goBack();
    } catch (e) {
      setError(e instanceof ApiError ? t(e.messageKey, (e.details ?? {}) as Record<string, string>) : t('error.unknown'));
    }
  }, [cfg.data, bal.data, add, update, proxy, canStaff, proxyAdd, employeeId, staffOptions, editId, t, nav]);

  return {
    schema: schema.data, loading: schema.isLoading || (!!editId && list.isLoading) || (canStaff && staff.isLoading), isError: schema.isError, retry: schema.refetch, submit, submitting: add.isPending || update.isPending || proxyAdd.isPending, proxy, canStaff, staffOptions, who, setWho, needBill,
    error, permissions, loadOptions, goBack: nav.goBack, balance: bal.data, config: cfg.data?.expense, readOnly: !!editId && (!editing || !canEditExpense(editing)),
    initialValues: editing
      ? ({ date: editing.date, category: editing.category, categoryOther: editing.categoryOther, amount: editing.amount, remark: editing.remark, vehicleId: editing.vehicleId, siteId: editing.siteId, billPhoto: editing.billPhoto } as FormValues)
      : ({ date: new Date().toISOString() } as FormValues),
  };
}

/** accounts.expense.team - MD / chief accountant: every employee's given / spent / balance. */
export function useExpenseTeamViewModel() {
  const m = useMonth();
  const q = useTeamExpenses(m.month);
  return {
    ...m, rows: q.data ?? [], loading: q.isLoading, error: q.isError, refreshing: q.isRefetching, refetch: q.refetch,
    open: useCallback((employeeId: string) => navigateTo(SCREEN.expenseTeamEmployee, { employeeId }), []),
  };
}

/** accounts.expense.team.employee - read-only list of one employee's expenses. */
export function useTeamEmployeeViewModel(employeeId: string) {
  const m = useMonth();
  const q = useTeamEmployeeExpenses(employeeId, m.month);
  const nav = useAppNavigation();
  const usage = q.data ? limitUsage(q.data.balance.monthSpent, q.data.balance.monthlyLimit) : 0;
  return { ...m, data: q.data, usage, tone: limitTone(usage), loading: q.isLoading, error: q.isError, refetch: q.refetch, goBack: nav.goBack, canSee: usePermission(P.FINANCE_AMOUNTS) };
}
