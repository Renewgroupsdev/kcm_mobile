import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Avatar, Button, Icon } from '@/components/atoms';
import { TextField } from '@/components/inputs';
import { BottomSheet, EmptyState } from '@/components/molecules';
import { makeStyles, useTheme } from '@/core/theme';
import { formatDate } from '@/core/utils/date';
import { StaffAttendanceRow, StaffLeaveRow } from '@/domain/models';

const useStyles = makeStyles(t => ({
  gap: { gap: t.spacing.md, paddingBottom: t.spacing.md },
  warn: { flexDirection: 'row', gap: t.spacing.sm, backgroundColor: t.colors.warningBg, borderRadius: t.radius.md, padding: t.spacing.md, alignItems: 'center' },
  grow: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.md, backgroundColor: t.colors.surfaceAlt, borderRadius: t.radius.lg, padding: t.spacing.md },
}));

export interface LeaveSheetProps { person: StaffAttendanceRow | null; reason: string; onReason: (v: string) => void; saving: boolean; onConfirm: () => void; onClose: () => void }

/** Start a long leave: the person disappears from the daily list until rejoin. */
export function LeaveSheet({ person, reason, onReason, saving, onConfirm, onClose }: LeaveSheetProps) {
  const s = useStyles();
  const { t } = useTranslation();
  const c = useTheme().colors;
  return (
    <BottomSheet visible={!!person} onClose={onClose} title={t('attendance.longLeave')}>
      <View style={s.gap}>
        <AppText variant="h3">{person?.name}</AppText>
        <View style={s.warn}>
          <Icon name="information-outline" color={c.warning} />
          <AppText variant="bodySmall" style={s.grow}>{t('attendance.leaveInfo')}</AppText>
        </View>
        <TextField label={t('attendance.leaveReason')} value={reason} onChangeText={onReason} />
        <Button title={t('attendance.startLeave')} leftIcon="beach" onPress={onConfirm} loading={saving} fullWidth />
      </View>
    </BottomSheet>
  );
}

export interface OnLeaveSheetProps { visible: boolean; people: StaffLeaveRow[]; busy: boolean; onRejoin: (p: StaffLeaveRow) => void; onClose: () => void; canMark: boolean }

/** Everyone on long leave, with a Rejoin button each. */
export function OnLeaveSheet({ visible, people, busy, onRejoin, onClose, canMark }: OnLeaveSheetProps) {
  const s = useStyles();
  const { t } = useTranslation();
  return (
    <BottomSheet visible={visible} onClose={onClose} title={t('attendance.onLeave')}>
      <View style={s.gap}>
        {people.length === 0 ? <EmptyState icon="beach" title={t('attendance.noOneOnLeave')} /> : people.map(p => (
          <View key={p.leaveId} style={s.row}>
            <Avatar name={p.name} size={44} />
            <View style={s.grow}>
              <AppText bold numberOfLines={1}>{p.name}</AppText>
              <AppText variant="caption" color="textSecondary">{t('attendance.since', { date: formatDate(p.startDate), days: p.days })}</AppText>
              {p.reason ? <AppText variant="caption" color="textSecondary" numberOfLines={1}>{p.reason}</AppText> : null}
            </View>
            {canMark ? <Button title={t('attendance.rejoin')} size="md" variant="outline" leftIcon="account-arrow-right" loading={busy} onPress={() => onRejoin(p)} /> : null}
          </View>
        ))}
      </View>
    </BottomSheet>
  );
}
