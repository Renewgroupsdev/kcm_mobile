import dayjs from 'dayjs';
import { useMemo, useState } from 'react';
import { useStaffMonth } from '@/data/queries';
import { istDate } from '@/core/utils/date';

export type HistoryMode = 'WEEK' | 'MONTH';
const thisMonth = (): string => istDate().slice(0, 7);

/** frontoffice.attendance.detail - one staff member: a week strip (pick a day) or the whole month. */
export function useStaffDetailViewModel(employeeId: string) {
  const [mode, setMode] = useState<HistoryMode>('WEEK');
  const [date, setDate] = useState(istDate);
  const [month, setMonth] = useState(thisMonth);
  const active = mode === 'WEEK' ? date.slice(0, 7) : month;
  const q = useStaffMonth(employeeId, active);
  const rows = useMemo(() => q.data?.rows ?? [], [q.data]);
  return {
    mode, toggleMode: () => setMode(m => (m === 'WEEK' ? 'MONTH' : 'WEEK')),
    date, setDate, dayRow: rows.find(r => r.date === date), rows,
    month, data: q.data, loading: q.isLoading, isError: q.isError, refetch: q.refetch, refreshing: q.isRefetching,
    prev: () => setMonth(m => dayjs(`${m}-01`).subtract(1, 'month').format('YYYY-MM')),
    next: () => setMonth(m => (m < thisMonth() ? dayjs(`${m}-01`).add(1, 'month').format('YYYY-MM') : m)),
    isCurrent: month >= thisMonth(),
  };
}
