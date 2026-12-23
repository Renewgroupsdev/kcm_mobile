import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError } from '@/core/api';
import { navigateTo, SCREEN } from '@/core/navigation';
import { toast } from '@/core/ui/toastStore';
import { useAddEmployee, useAppConfigQuery, useStaffRoster } from '@/data/queries';
import { Role } from '@/domain/models';

export interface EmployeeRow { employeeId: string; name: string; phone: string; role: Role; designation: string; onLeave: boolean }

/** frontoffice.employees - everyone the front office handles + adding a new person. */
export function useStaffEmployeesViewModel() {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const roster = useStaffRoster({});
  const cfg = useAppConfigQuery();
  const add = useAddEmployee();
  const [sheet, setSheet] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [designation, setDesignation] = useState('');
  const [role, setRole] = useState<Role | ''>('');
  const [error, setError] = useState<string | null>(null);
  const roles = cfg.data?.frontOffice.staffRoles ?? [];

  const rows = useMemo<EmployeeRow[]>(() => {
    const all = [
      ...(roster.data?.rows ?? []).map(r => ({ ...r, onLeave: false })),
      ...(roster.data?.onLeave ?? []).map(r => ({ ...r, onLeave: true })),
    ];
    const q = search.trim().toLowerCase();
    return all.filter(r => !q || r.name.toLowerCase().includes(q) || r.phone.includes(q))
      .map(r => ({ employeeId: r.employeeId, name: r.name, phone: r.phone, role: r.role, designation: r.designation, onLeave: r.onLeave }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [roster.data, search]);

  const close = useCallback(() => { setSheet(false); setError(null); }, []);
  const submit = useCallback(async () => {
    setError(null);
    if (!name.trim() || !role) {
      return setError(t('validation.required'));
    }
    if (!/^\d{10}$/.test(phone.trim())) {
      return setError(t('error.invalidPhone'));
    }
    try {
      await add.mutateAsync({ name: name.trim(), phone: phone.trim(), role, designation: designation.trim() || undefined });
      toast.success(t('employee.added', { name: name.trim() }));
      setName(''); setPhone(''); setDesignation(''); setRole('');
      setSheet(false);
    } catch (e) {
      setError(e instanceof ApiError ? t(e.messageKey) : t('error.unknown'));
    }
  }, [name, phone, designation, role, add, t]);

  return {
    rows, search, setSearch, loading: roster.isLoading, error: roster.isError, refreshing: roster.isRefetching, refetch: roster.refetch,
    open: useCallback((employeeId: string) => navigateTo(SCREEN.staffAttendanceDetail, { employeeId }), []),
    sheet, openSheet: () => setSheet(true), close, roles, form: { name, setName, phone, setPhone, designation, setDesignation, role, setRole }, formError: error, saving: add.isPending, submit,
  };
}
