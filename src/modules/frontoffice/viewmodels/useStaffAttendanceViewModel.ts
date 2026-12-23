import { useCallback, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { ApiError } from '@/core/api';
import { navigateTo, SCREEN } from '@/core/navigation';
import { confirmDialog } from '@/core/ui/dialogStore';
import { hapticSuccess } from '@/core/services/camera';
import { toast } from '@/core/ui/toastStore';
import { istDate } from '@/core/utils/date';
import { useRejoin, useSaveAttendance, useStaffRoster, useStartLeave } from '@/data/queries';
import { AttendanceStatus, AttendanceSummary, StaffAttendanceRow, StaffLeaveRow } from '@/domain/models';
import { markedShare, summarizeAttendance } from '@/domain/rules';

/**
 * frontoffice.attendance - opens with nothing selected (earlier saves are not pre-selected; see History). Two ways:
 *  - DIRECT (default): tap Present / Absent on a person, it is saved at once.
 *  - SELECT: tick "Select All" -> everyone gets a check; untick people if needed; the Save button (only now visible) marks them Present.
 */
export function useStaffAttendanceViewModel() {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  /** Direct taps done in this visit (display only). */
  const [picked, setPicked] = useState<Record<string, AttendanceStatus>>({});
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<Record<string, true>>({});
  const [leaveFor, setLeaveFor] = useState<StaffAttendanceRow | null>(null);
  const [reason, setReason] = useState('');
  const [leaveOpen, setLeaveOpen] = useState(false);
  const q = useStaffRoster({});
  /** REPORT: saved attendance of everyone for a chosen day (read only); tap a person for their history. */
  const [report, setReport] = useState(false);
  const [reportDate, setReportDate] = useState(istDate);
  const rep = useStaffRoster({ date: reportDate }, report);
  const inDetail = useRef(false);
  // Tabs stay mounted, so the report view would otherwise still be open when the tab is tapped again: always start on the attendance list.
  // Coming back from a person's history keeps the report, because that is where the user was.
  useFocusEffect(useCallback(() => {
    if (inDetail.current) {
      inDetail.current = false;
      return;
    }
    setReport(false);
    setReportDate(istDate());
  }, []));
  const saveM = useSaveAttendance();
  const leaveM = useStartLeave();
  const rejoinM = useRejoin();
  const fail = useCallback((e: unknown) => toast.error(e instanceof ApiError ? t(e.messageKey, (e.details ?? {}) as Record<string, string>) : t('error.unknown')), [t]);

  const everyone = useMemo(() => q.data?.rows ?? [], [q.data]);
  /** What each row shows: this visit's choices; in select mode a ticked row counts as Present. */
  const all = useMemo<StaffAttendanceRow[]>(
    () => everyone.map(r => ({ ...r, state: picked[r.employeeId] ?? (selectMode && selected[r.employeeId] ? 'PRESENT' : 'NOT_MARKED') })),
    [everyone, picked, selectMode, selected],
  );
  const summary = useMemo<AttendanceSummary | undefined>(() => (q.data ? summarizeAttendance(all, q.data.onLeave.length) : undefined), [all, q.data]);
  const needle = search.trim().toLowerCase();
  const rows = useMemo(() => all.filter(r => !needle || `${r.name} ${r.phone}`.toLowerCase().includes(needle)), [all, needle]);
  const onLeave = useMemo(() => (q.data?.onLeave ?? []).filter(p => !needle || `${p.name} ${p.phone}`.toLowerCase().includes(needle)), [q.data, needle]);
  const selectedIds = useMemo(() => everyone.filter(r => selected[r.employeeId]).map(r => r.employeeId), [everyone, selected]);
  const allSelected = selectMode && everyone.length > 0 && selectedIds.length === everyone.length;

  /** DIRECT: one tap, saved now. */
  const choose = useCallback(async (row: StaffAttendanceRow, status: AttendanceStatus) => {
    setPicked(p => ({ ...p, [row.employeeId]: status }));
    try {
      await saveM.mutateAsync([{ employeeId: row.employeeId, status }]);
      hapticSuccess();
    } catch (e) {
      setPicked(p => Object.fromEntries(Object.entries(p).filter(([k]) => k !== row.employeeId)));
      fail(e);
    }
  }, [saveM, fail]);

  /** Select All box: first tap ticks everyone and opens SELECT mode; tap again leaves it. */
  const toggleSelectAll = useCallback(() => {
    if (allSelected) {
      setSelectMode(false);
      setSelected({});
      return;
    }
    setSelectMode(true);
    setSelected(Object.fromEntries(everyone.map(r => [r.employeeId, true as const])));
  }, [allSelected, everyone]);
  const toggle = useCallback((row: StaffAttendanceRow) => setSelected(s => (s[row.employeeId] ? Object.fromEntries(Object.entries(s).filter(([k]) => k !== row.employeeId)) as Record<string, true> : { ...s, [row.employeeId]: true })), []);

  /** SELECT: ticked people are saved as Present. */
  const save = useCallback(async () => {
    if (!selectedIds.length) {
      return;
    }
    try {
      const r = await saveM.mutateAsync(selectedIds.map(employeeId => ({ employeeId, status: 'PRESENT' as const })));
      hapticSuccess();
      setPicked(p => ({ ...p, ...Object.fromEntries(selectedIds.map(id => [id, 'PRESENT' as const])) }));
      setSelectMode(false);
      setSelected({});
      toast.success(t('attendance.saved', { count: r.updated }));
    } catch (e) {
      fail(e);
    }
  }, [selectedIds, saveM, t, fail]);

  const closeLeave = useCallback(() => { setLeaveFor(null); setReason(''); }, []);
  const confirmLeave = useCallback(async () => {
    if (!leaveFor) {
      return;
    }
    try {
      await leaveM.mutateAsync({ employeeId: leaveFor.employeeId, reason: reason.trim() || undefined });
      hapticSuccess();
      toast.success(t('attendance.leaveStarted', { name: leaveFor.name }));
      closeLeave();
    } catch (e) {
      fail(e);
    }
  }, [leaveFor, reason, leaveM, t, closeLeave, fail]);

  const rejoin = useCallback(async (p: StaffLeaveRow) => {
    const ok = await confirmDialog({ title: t('attendance.rejoinTitle', { name: p.name }), message: t('attendance.rejoinMsg'), confirmLabel: t('attendance.rejoin'), icon: 'account-check' });
    if (!ok) {
      return;
    }
    try {
      await rejoinM.mutateAsync(p.employeeId);
      hapticSuccess();
      toast.success(t('attendance.rejoined', { name: p.name }));
    } catch (e) {
      fail(e);
    }
  }, [rejoinM, t, fail]);

  return {
    report, toggleReport: useCallback(() => setReport(v => !v), []), reportDate, setReportDate, reportData: rep.data, reportLoading: rep.isLoading, reportRefetch: rep.refetch,
    data: q.data, summary, rows, share: summary ? markedShare(summary) : 0, onLeave, search, setSearch,
    loading: q.isLoading, isError: q.isError, refreshing: q.isRefetching, refetch: q.refetch,
    selectMode, allSelected, toggleSelectAll, toggle, choose, save, saving: saveM.isPending, selectedCount: selectedIds.length,
    leaveFor, askLeave: setLeaveFor, closeLeave, reason, setReason, confirmLeave, leaving: leaveM.isPending,
    leaveOpen, openLeaveList: useCallback(() => setLeaveOpen(true), []), closeLeaveList: useCallback(() => setLeaveOpen(false), []), rejoin, rejoining: rejoinM.isPending,
    openDetail: useCallback((employeeId: string) => { inDetail.current = true; navigateTo(SCREEN.staffAttendanceDetail, { employeeId }); }, []),
  };
}
