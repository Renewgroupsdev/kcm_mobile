import { useMemo, useState } from 'react';
import dayjs from 'dayjs';
import { istDate } from '@/core/utils/date';
import { useAppNavigation } from '@/core/navigation';
import { useDueReminders } from '@/data/queries';
import { DueReminder } from '@/domain/models/views';

export type ReminderSegment = 'EMI' | 'DOC' | 'EWAY';
export const SEGMENT_KINDS: Record<ReminderSegment, DueReminder['kind'][]> = { EMI: ['EMI'], DOC: ['DOC', 'TAX'], EWAY: ['EWAY'] };

/** Reminders list (EMI | Vehicle documents | E-way) and month calendar. */
export function useRemindersViewModel() {
  const nav = useAppNavigation();
  const [segment, setSegment] = useState<ReminderSegment>('EMI');
  const [calendar, setCalendar] = useState(false);
  const [month, setMonth] = useState(() => dayjs().startOf('month'));
  const [selected, setSelected] = useState<string | null>(null);
  const [detail, setDetail] = useState<DueReminder | null>(null);

  const soon = useDueReminders();
  const range = useMemo(() => ({ from: month.startOf('month').toISOString(), to: month.endOf('month').toISOString() }), [month]);
  const monthQ = useDueReminders(calendar ? range : undefined);

  const items = useMemo(() => (soon.data ?? []).filter(r => SEGMENT_KINDS[segment].includes(r.kind)), [soon.data, segment]);
  const monthItems = useMemo(() => (calendar ? monthQ.data ?? [] : []), [calendar, monthQ.data]);
  const dots = useMemo(() => {
    const m: Record<string, number> = {};
    monthItems.forEach(r => { const d = istDate(r.dueDate); m[d] = (m[d] ?? 0) + 1; });
    return m;
  }, [monthItems]);
  const dayItems = useMemo(() => (selected ? monthItems.filter(r => istDate(r.dueDate) === selected) : []), [monthItems, selected]);

  return {
    segment, setSegment, items, calendar, toggleCalendar: () => setCalendar(c => !c), month, dots, dayItems, selected, setSelected,
    prevMonth: () => { setMonth(m => m.subtract(1, 'month')); setSelected(null); },
    nextMonth: () => { setMonth(m => m.add(1, 'month')); setSelected(null); },
    detail, openDetail: setDetail, closeDetail: () => setDetail(null),
    loading: soon.isLoading, error: soon.isError, refreshing: soon.isRefetching, refetch: soon.refetch, goBack: nav.goBack,
  };
}
