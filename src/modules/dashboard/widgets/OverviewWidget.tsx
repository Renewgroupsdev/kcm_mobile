import React from 'react';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { AppText, Icon } from '@/components/atoms';
import { Card } from '@/components/molecules';
import { navigateTo, SCREEN } from '@/core/navigation';
import { makeStyles, useTheme } from '@/core/theme';
import { OverviewData } from '../viewmodels/widgetData';
import { ExpenseOverviewCard } from './ExpenseOverviewCard';

const SIZE = 78;
const STROKE = 9;

const useStyles = makeStyles(t => ({
  gap: { gap: t.spacing.md },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: t.spacing.md },
  more: { flexDirection: 'row', alignItems: 'center' },
  body: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.lg },
  ring: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' },
  center: { position: 'absolute', alignItems: 'center' },
  grid: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm },
  tile: { width: '48%', flexGrow: 1, borderRadius: 16, paddingVertical: t.spacing.sm, paddingHorizontal: t.spacing.md },
  split: { flexDirection: 'row', gap: t.spacing.sm },
  box: { flex: 1, borderRadius: 18, padding: t.spacing.md, gap: 2 },
  grow: { flex: 1 },
  staffRow: { marginTop: t.spacing.md, flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm, borderRadius: 16, padding: t.spacing.md },
  note: { marginTop: t.spacing.md, flexDirection: 'row', alignItems: 'center', gap: 6 },
}));

/** Front-office home: today's attendance (ring + four counts) and the expenses entered (today / this month). */
export function OverviewWidget({ data }: { data: OverviewData }) {
  const s = useStyles();
  const { t } = useTranslation();
  const c = useTheme().colors;
  const a = data.attendance;
  const r = (SIZE - STROKE) / 2;
  const circ = 2 * Math.PI * r;
  const done = a.total - a.notMarked;
  const share = a.total ? done / a.total : 0;
  const tiles = [
    { label: t('attendance.present'), value: a.present, fg: c.success, bg: c.successBg },
    { label: t('attendance.absent'), value: a.absent, fg: c.danger, bg: c.dangerBg },
    { label: t('attendance.pending'), value: a.notMarked, fg: c.warning, bg: c.warningBg },
    { label: t('attendance.onLeave'), value: a.onLeave, fg: c.info, bg: c.infoBg },
  ];
  return (
    <View style={s.gap}>
      <Card onPress={() => navigateTo(SCREEN.staffAttendance)} accessibilityLabel={t('dash.attendanceToday')}>
        <View style={s.head}>
          <AppText variant="h3">{t('dash.attendanceToday')}</AppText>
          <View style={s.more}><AppText variant="caption" bold color="primary">{t('action.open')}</AppText><Icon name="chevron-right" size={18} color="primary" /></View>
        </View>
        <View style={s.body}>
          <View style={s.ring}>
            <Svg width={SIZE} height={SIZE}>
              <Circle cx={SIZE / 2} cy={SIZE / 2} r={r} stroke={c.border} strokeWidth={STROKE} fill="none" />
              <Circle cx={SIZE / 2} cy={SIZE / 2} r={r} stroke={c.success} strokeWidth={STROKE} fill="none" strokeLinecap="round" strokeDasharray={`${circ * share} ${circ}`} rotation={-90} origin={`${SIZE / 2}, ${SIZE / 2}`} />
            </Svg>
            <View style={s.center}><AppText variant="h3" tabular>{done}/{a.total}</AppText></View>
          </View>
          <View style={s.grid}>
            {tiles.map(x => (
              <View key={x.label} style={[s.tile, { backgroundColor: x.bg }]}>
                <AppText variant="h2" tabular style={{ color: x.fg }}>{x.value}</AppText>
                <AppText variant="caption" color="textSecondary" numberOfLines={1}>{x.label}</AppText>
              </View>
            ))}
          </View>
        </View>
      </Card>
      <ExpenseOverviewCard data={data} />
    </View>
  );
}
