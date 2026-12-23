import React from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Button, Icon } from '@/components/atoms';
import { SearchBar } from '@/components/inputs';
import { EmptyState, ErrorState, LoadingState } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { usePermission } from '@/core/permissions';
import { P } from '@/core/permissions/permissions';
import { makeStyles, useTheme } from '@/core/theme';
import { formatDate } from '@/core/utils/date';
import { AttendanceReport } from '../components/AttendanceReport';
import { LeaveSheet, OnLeaveSheet } from '../components/LeaveSheets';
import { StaffCard } from '../components/StaffCard';
import { useStaffAttendanceViewModel } from '../viewmodels/useStaffAttendanceViewModel';

const useStyles = makeStyles(t => ({
  gap: { gap: t.spacing.md },
  list: { gap: t.spacing.sm },
  counts: { flexDirection: 'row', gap: t.spacing.sm },
  count: { flex: 1, alignItems: 'center', borderRadius: t.radius.lg, paddingVertical: t.spacing.md },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  box: { padding: t.spacing.xs },
  right: { flexDirection: 'row', alignItems: 'center' },
  leave: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: t.spacing.md },
}));

/** frontoffice.attendance - opens blank. Tap Present / Absent on a person (saved at once), or tick Select All and Save. */
export function StaffAttendanceScreen() {
  const s = useStyles();
  const { t } = useTranslation();
  const c = useTheme().colors;
  const vm = useStaffAttendanceViewModel();
  const canMark = usePermission(P.ATTENDANCE_MARK);
  const sum = vm.summary;
  const counts = [
    { label: t('attendance.present'), value: sum?.present ?? 0, color: c.success, bg: c.successBg },
    { label: t('attendance.absent'), value: sum?.absent ?? 0, color: c.danger, bg: c.dangerBg },
    { label: t('attendance.pending'), value: sum?.notMarked ?? 0, color: c.warning, bg: c.warningBg },
  ];
  return (
    <ScreenContainer
      title={t(vm.report ? 'attendance.report' : 'nav.staffAttendance')} subtitle={vm.data ? formatDate(vm.data.date) : undefined} refreshing={vm.refreshing} onRefresh={() => { vm.refetch(); vm.reportRefetch(); }}
      headerRight={(
        <View style={s.right}>
          <Pressable style={s.leave} onPress={vm.toggleReport} accessibilityRole="button" accessibilityLabel={t('attendance.report')}>
            <Icon name={vm.report ? 'account-check' : 'clipboard-list-outline'} size={22} color="primaryContrast" />
          </Pressable>
          {canMark ? (
            <Pressable style={s.leave} onPress={vm.openLeaveList} accessibilityRole="button" accessibilityLabel={t('attendance.onLeave')}>
              <Icon name="beach" size={20} color="primaryContrast" />
              <AppText variant="bodySmall" bold color="primaryContrast">{vm.onLeave.length}</AppText>
            </Pressable>
          ) : null}
        </View>
      )}
      compactFooter
      footer={canMark && vm.selectMode && !vm.report ? <Button title={t('attendance.saveCount', { count: vm.selectedCount })} onPress={vm.save} loading={vm.saving} disabled={!vm.selectedCount} fullWidth /> : undefined}>
      {vm.report ? <AttendanceReport date={vm.reportDate} onDate={vm.setReportDate} data={vm.reportData} loading={vm.reportLoading} onOpen={vm.openDetail} /> : <View style={s.gap}>
        <View style={s.counts}>
          {counts.map(x => (
            <View key={x.label} style={[s.count, { backgroundColor: x.bg }]}>
              <AppText variant="h1" tabular style={{ color: x.color }}>{x.value}</AppText>
              <AppText variant="caption" color="textSecondary">{x.label}</AppText>
            </View>
          ))}
        </View>
        <SearchBar value={vm.search} onChangeText={vm.setSearch} placeholder={t('attendance.search')} />
        <View style={s.head}>
          <AppText variant="h3">{t('attendance.staffCount', { count: vm.rows.length })}</AppText>
          {canMark ? (
            <Pressable style={s.box} onPress={vm.toggleSelectAll} hitSlop={10} accessibilityRole="checkbox" accessibilityState={{ checked: vm.allSelected }} accessibilityLabel={t('attendance.selectAll')}>
              <Icon name={vm.allSelected ? 'checkbox-marked' : 'checkbox-blank-outline'} size={28} color={vm.allSelected ? 'primary' : 'textSecondary'} />
            </Pressable>
          ) : null}
        </View>
        {vm.loading ? <LoadingState /> : vm.isError ? <ErrorState onRetry={vm.refetch} /> : vm.rows.length === 0 ? <EmptyState icon="account-search-outline" title={t('attendance.empty')} /> : (
          <View style={s.list}>
            {vm.rows.map(r => (
              <StaffCard
                key={r.employeeId} row={r} canMark={canMark} selectMode={vm.selectMode} selected={r.state === 'PRESENT' && vm.selectMode}
                onToggle={() => vm.toggle(r)} onMark={st => vm.choose(r, st)} onMenu={() => vm.askLeave(r)} onOpen={() => vm.openDetail(r.employeeId)}
              />
            ))}
          </View>
        )}
      </View>}
      <LeaveSheet person={vm.leaveFor} reason={vm.reason} onReason={vm.setReason} saving={vm.leaving} onConfirm={vm.confirmLeave} onClose={vm.closeLeave} />
      <OnLeaveSheet visible={vm.leaveOpen} people={vm.onLeave} busy={vm.rejoining} onRejoin={vm.rejoin} onClose={vm.closeLeaveList} canMark={canMark} />
    </ScreenContainer>
  );
}
