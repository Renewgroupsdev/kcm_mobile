import React from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';
import { AppText, Avatar, Icon, IconButton, StatusPill } from '@/components/atoms';
import { Card, EmptyState, ErrorState, LoadingState, WeekStrip } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { useAppNavigation } from '@/core/navigation';
import { makeStyles, useTheme } from '@/core/theme';
import { formatDate, formatTime } from '@/core/utils/date';
import { AttendanceHistoryRow } from '@/domain/models';
import { useStaffDetailViewModel } from '../viewmodels/useStaffDetailViewModel';

const useStyles = makeStyles(t => ({
  gap: { gap: t.spacing.md },
  who: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.md },
  grow: { flex: 1 },
  stats: { flexDirection: 'row' },
  stat: { flex: 1, alignItems: 'center' },
  sep: { borderLeftWidth: 1, borderLeftColor: t.colors.border },
  month: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  right: { flexDirection: 'row', alignItems: 'center' },
  mode: { flexDirection: 'row', alignItems: 'center', borderRadius: t.radius.pill, paddingLeft: t.spacing.md, paddingRight: t.spacing.sm, paddingVertical: 6, backgroundColor: t.colors.surfaceAlt },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  meta: { marginTop: t.spacing.xs },
}));

function DayCard({ r }: { r: AttendanceHistoryRow }) {
  const s = useStyles();
  const { t } = useTranslation();
  return (
    <Card>
      <View style={s.row}>
        <AppText bold>{formatDate(r.date)} · {dayjs(r.date).format('ddd')}</AppText>
        <StatusPill status={r.status} label={t(`attendance.day.${r.status}`)} />
      </View>
      {r.markedAt ? <AppText variant="caption" color="textSecondary" style={s.meta}>{t('attendance.markedLine', { time: formatTime(r.markedAt), name: r.markedByName ?? '-' })}</AppText> : null}
      {r.remark ? <AppText variant="caption" color="textSecondary">{r.remark}</AppText> : null}
    </Card>
  );
}

/** frontoffice.attendance.detail - one person: counts, then a week strip (pick a day) or the whole month. */
export function StaffAttendanceDetailScreen({ route }: { route?: { params?: { employeeId?: string } } }) {
  const s = useStyles();
  const { t } = useTranslation();
  const nav = useAppNavigation();
  const c = useTheme().colors;
  const vm = useStaffDetailViewModel(route?.params?.employeeId ?? '');
  const d = vm.data;
  const tone: Record<string, string> = { PRESENT: c.success, ABSENT: c.danger, LEAVE: c.info };
  const stat = (label: string, value: number, color: string, first = false) => (
    <View style={[s.stat, !first && s.sep]}><AppText variant="h1" tabular style={{ color }}>{value}</AppText><AppText variant="caption" color="textSecondary">{label}</AppText></View>
  );
  const modeToggle = (
    <Pressable onPress={vm.toggleMode} accessibilityRole="button" style={s.mode}>
      <AppText variant="bodySmall" bold>{t(vm.mode === 'WEEK' ? 'attendance.weekly' : 'attendance.monthly')}</AppText>
      <Icon name="menu-down" size={18} />
    </Pressable>
  );
  return (
    <ScreenContainer title={t('attendance.history')} onBack={nav.goBack} refreshing={vm.refreshing} onRefresh={() => { vm.refetch(); }}>
      {vm.loading ? <LoadingState /> : vm.isError || !d ? <ErrorState onRetry={vm.refetch} /> : (
        <View style={s.gap}>
          <Card>
            <View style={s.who}>
              <Avatar name={d.name} size={48} />
              <View style={s.grow}>
                <AppText variant="h3" numberOfLines={1}>{d.name}</AppText>
                <AppText variant="caption" color="textSecondary">{t(`role.${d.role}`)} · {d.designation}</AppText>
                {d.onLeaveNow ? <AppText variant="caption" color="warning" bold>{t('attendance.onLeaveNow')}</AppText> : null}
              </View>
            </View>
            <View style={[s.stats, { marginTop: 16 }]}>{stat(t('attendance.present'), d.presentDays, c.success, true)}{stat(t('attendance.absent'), d.absentDays, c.danger)}{stat(t('attendance.onLeave'), d.leaveDays, c.info)}</View>
          </Card>
          {vm.mode === 'WEEK' ? (
            <>
              <WeekStrip selected={vm.date} onSelect={vm.setDate} marks={Object.fromEntries(vm.rows.map(r => [r.date, tone[r.status]]))} right={modeToggle} />
              {vm.dayRow ? <DayCard r={vm.dayRow} /> : <EmptyState icon="calendar-blank-outline" title={t('attendance.noRecord')} />}
            </>
          ) : (
            <>
              <View style={s.month}>
                <View style={s.right}>
                  <IconButton icon="chevron-left" accessibilityLabel={t('action.back')} onPress={vm.prev} />
                  <AppText variant="h3">{dayjs(`${vm.month}-01`).format('MMMM YYYY')}</AppText>
                  <IconButton icon="chevron-right" accessibilityLabel={t('action.back')} onPress={vm.next} disabled={vm.isCurrent} />
                </View>
                {modeToggle}
              </View>
              {d.rows.length === 0 ? <EmptyState icon="calendar-blank-outline" title={t('attendance.noDays')} /> : d.rows.map(r => <DayCard key={r.date} r={r} />)}
            </>
          )}
        </View>
      )}
    </ScreenContainer>
  );
}
