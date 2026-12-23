import React from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Avatar, Icon } from '@/components/atoms';
import { makeStyles, useTheme } from '@/core/theme';
import { AttendanceStatus, StaffAttendanceRow } from '@/domain/models';

const useStyles = makeStyles(t => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.md, borderRadius: t.radius.lg, padding: t.spacing.md, ...t.elevation.card },
  grow: { flex: 1, minWidth: 70 },
  pills: { flexDirection: 'row', gap: 6 },
  pill: { minWidth: 58, height: 34, paddingHorizontal: 8, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  check: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
}));

export interface StaffCardProps {
  row: StaffAttendanceRow; canMark: boolean;
  /** SELECT mode: only a check circle on the right; tapping the row ticks / unticks it. */
  selectMode: boolean; selected: boolean; onToggle: () => void;
  /** DIRECT mode: Present / Absent buttons, saved at once. */
  onMark: (s: AttendanceStatus) => void; onMenu: () => void; onOpen: () => void;
}

/** One person. DIRECT: avatar, name, Present / Absent buttons. SELECT: avatar, name, blue check circle. */
export function StaffCard({ row, canMark, selectMode, selected, onToggle, onMark, onMenu, onOpen }: StaffCardProps) {
  const s = useStyles();
  const { t } = useTranslation();
  const c = useTheme().colors;
  const pill = (status: AttendanceStatus) => {
    const on = row.state === status;
    const color = status === 'PRESENT' ? c.success : c.danger;
    const soft = status === 'PRESENT' ? c.successBg : c.dangerBg;
    const label = t(status === 'PRESENT' ? 'attendance.present' : 'attendance.absent');
    return (
      <Pressable
        key={status} disabled={!canMark} onPress={() => onMark(status)} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${row.name} ${label}`}
        style={[s.pill, { backgroundColor: on ? color : soft }]}>
        <AppText variant="caption" bold numberOfLines={1} style={{ color: on ? c.primaryContrast : color }}>{label}</AppText>
      </Pressable>
    );
  };
  if (selectMode) {
    return (
      <Pressable onPress={onToggle} accessibilityRole="checkbox" accessibilityState={{ checked: selected }} accessibilityLabel={row.name} style={[s.row, { backgroundColor: selected ? c.infoBg : c.surface }]}>
        <Avatar name={row.name} size={44} />
        <View style={s.grow}>
          <AppText variant="h3" numberOfLines={1}>{row.name}</AppText>
          <AppText variant="caption" color="textSecondary" numberOfLines={1}>{t(`role.${row.role}`)}</AppText>
        </View>
        <View style={[s.check, { backgroundColor: selected ? c.info : 'transparent', borderColor: selected ? c.info : c.border }]}>
          {selected ? <Icon name="check" size={16} color={c.primaryContrast} /> : null}
        </View>
      </Pressable>
    );
  }
  return (
    <View style={[s.row, { backgroundColor: c.surface }]}>
      <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={row.name}><Avatar name={row.name} size={44} /></Pressable>
      <Pressable style={s.grow} onPress={onOpen}>
        <AppText variant="h3" numberOfLines={1}>{row.name}</AppText>
        <AppText variant="caption" color="textSecondary" numberOfLines={1}>{t(`role.${row.role}`)}</AppText>
      </Pressable>
      {canMark ? <View style={s.pills}>{pill('PRESENT')}{pill('ABSENT')}</View> : null}
      {canMark ? <Pressable onPress={onMenu} hitSlop={8} accessibilityRole="button" accessibilityLabel={t('attendance.more')}><Icon name="dots-vertical" size={20} color="textSecondary" /></Pressable> : null}
    </View>
  );
}
