import React from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Avatar, StatusPill } from '@/components/atoms';
import { EmptyState, LoadingState, WeekStrip } from '@/components/molecules';
import { makeStyles, useTheme } from '@/core/theme';
import { formatTime } from '@/core/utils/date';
import { StaffAttendanceDay } from '@/domain/models';

const useStyles = makeStyles(t => ({
  gap: { gap: t.spacing.md },
  counts: { flexDirection: 'row', gap: t.spacing.sm },
  count: { flex: 1, alignItems: 'center', borderRadius: t.radius.lg, paddingVertical: t.spacing.md },
  list: { gap: t.spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.md, backgroundColor: t.colors.surface, borderRadius: t.radius.lg, padding: t.spacing.md, ...t.elevation.card },
  grow: { flex: 1 },
}));

export interface AttendanceReportProps {
  date: string; onDate: (d: string) => void; data?: StaffAttendanceDay; loading: boolean; onOpen: (employeeId: string) => void;
}

/** Everyone's saved attendance for one day: pick the day on the strip, see counts and each person's status, tap a person for their history. */
export function AttendanceReport({ date, onDate, data, loading, onOpen }: AttendanceReportProps) {
  const s = useStyles();
  const { t } = useTranslation();
  const c = useTheme().colors;
  const sum = data?.summary;
  const counts = [
    { label: t('attendance.present'), value: sum?.present ?? 0, color: c.success, bg: c.successBg },
    { label: t('attendance.absent'), value: sum?.absent ?? 0, color: c.danger, bg: c.dangerBg },
    { label: t('attendance.notMarked'), value: sum?.notMarked ?? 0, color: c.warning, bg: c.warningBg },
    { label: t('attendance.onLeave'), value: sum?.onLeave ?? 0, color: c.info, bg: c.infoBg },
  ];
  const people = [
    ...(data?.rows ?? []).map(r => ({ id: r.employeeId, name: r.name, role: r.role, status: r.state as string, time: r.markedAt })),
    ...(data?.onLeave ?? []).map(p => ({ id: p.employeeId, name: p.name, role: p.role, status: 'LEAVE', time: undefined })),
  ];
  return (
    <View style={s.gap}>
      <WeekStrip selected={date} onSelect={onDate} />
      <View style={s.counts}>
        {counts.map(x => (
          <View key={x.label} style={[s.count, { backgroundColor: x.bg }]}>
            <AppText variant="h2" tabular style={{ color: x.color }}>{x.value}</AppText>
            <AppText variant="caption" color="textSecondary" numberOfLines={1}>{x.label}</AppText>
          </View>
        ))}
      </View>
      {loading ? <LoadingState /> : people.length === 0 ? <EmptyState icon="account-search-outline" title={t('attendance.empty')} /> : (
        <View style={s.list}>
          {people.map(p => (
            <Pressable key={p.id} style={s.row} onPress={() => onOpen(p.id)} accessibilityRole="button" accessibilityLabel={p.name}>
              <Avatar name={p.name} size={44} />
              <View style={s.grow}>
                <AppText variant="h3" numberOfLines={1}>{p.name}</AppText>
                <AppText variant="caption" color="textSecondary" numberOfLines={1}>{t(`role.${p.role}`)}{p.time ? ` · ${formatTime(p.time)}` : ''}</AppText>
              </View>
              <StatusPill status={p.status} label={t(`attendance.day.${p.status === 'NOT_MARKED' ? 'NOT_MARKED' : p.status}`)} />
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}
