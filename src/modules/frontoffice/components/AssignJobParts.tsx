import React from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Avatar, Icon } from '@/components/atoms';
import { formatTime } from '@/core/utils/date';
import { makeStyles, useTheme } from '@/core/theme';
import { AssignedJob } from '@/domain/models';
import { TYPE_ICON } from '@/modules/accounts/components/VehicleParts';

const useStyles = makeStyles(t => ({
  day: { width: 54, height: 70, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginRight: t.spacing.sm, borderWidth: 1 },
  dot: { width: 5, height: 5, borderRadius: 3, marginTop: 3 },
  stats: { flexDirection: 'row', borderRadius: 22, paddingVertical: t.spacing.md, ...t.elevation.card },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  card: { flexDirection: 'row', borderRadius: 24, overflow: 'hidden', ...t.elevation.card },
  bar: { width: 6 },
  time: { width: 74, alignItems: 'center', justifyContent: 'center', paddingVertical: t.spacing.md, gap: 4 },
  line: { width: 2, height: 18, borderRadius: 1 },
  body: { flex: 1, padding: t.spacing.md, paddingLeft: t.spacing.sm, gap: t.spacing.sm },
  head: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm },
  badge: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1, minWidth: 60 },
  pill: { borderRadius: 999, paddingVertical: 3, paddingHorizontal: 10 },
  where: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  foot: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm, marginTop: 2 },
}));

/** A day tile: weekday over date number, filled when picked, a dot under today. */
export function DayTile({ weekday, num, selected, isToday, onPress }: { weekday: string; num: string; selected: boolean; isToday: boolean; onPress: () => void }) {
  const s = useStyles();
  const c = useTheme().colors;
  const fg = selected ? c.primaryContrast : c.textPrimary;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${weekday} ${num}`} accessibilityState={{ selected }} onPress={onPress} style={[s.day, { backgroundColor: selected ? c.primary : c.surface, borderColor: selected ? c.primary : c.border }]}>
      <AppText variant="caption" style={{ color: selected ? 'rgba(255,255,255,0.8)' : c.textSecondary }}>{weekday}</AppText>
      <AppText variant="h2" bold style={{ color: fg }}>{num}</AppText>
      <View style={[s.dot, { backgroundColor: isToday ? (selected ? c.primaryContrast : c.accent) : 'transparent' }]} />
    </Pressable>
  );
}

/** Planned / Started / Done counts for the day in one strip. */
export function DayStats({ counts }: { counts: { ASSIGNED: number; STARTED: number; COMPLETED: number } }) {
  const s = useStyles();
  const { t } = useTranslation();
  const c = useTheme().colors;
  const items = [
    { key: 'planned', n: counts.ASSIGNED, color: c.primary }, { key: 'started', n: counts.STARTED, color: c.warning }, { key: 'done', n: counts.COMPLETED, color: c.success },
  ];
  return (
    <View style={[s.stats, { backgroundColor: c.surface }]}>
      {items.map(i => (
        <View key={i.key} style={s.stat}>
          <AppText variant="h1" bold tabular style={{ color: i.color }}>{i.n}</AppText>
          <AppText variant="caption" color="textSecondary">{t(`assign.${i.key}`)}</AppText>
        </View>
      ))}
    </View>
  );
}

/** One planned job: time on the left, then vehicle, where (site + customer), who goes, and Cancel while it has not started. */
export function JobCard({ job: j, onCancel, onEdit }: { job: AssignedJob; onCancel: (j: AssignedJob) => void; onEdit: (j: AssignedJob) => void }) {
  const s = useStyles();
  const { t } = useTranslation();
  const c = useTheme().colors;
  const tone = j.status === 'COMPLETED' ? c.success : j.status === 'STARTED' ? c.warning : c.primary;
  const toneBg = j.status === 'COMPLETED' ? c.successBg : j.status === 'STARTED' ? c.warningBg : c.infoBg;
  const [from, fromAp] = formatTime(j.start).split(' ');
  const [to, toAp] = formatTime(j.end).split(' ');
  return (
    <View style={[s.card, { backgroundColor: c.surface }]}>
      <View style={[s.bar, { backgroundColor: tone }]} />
      <View style={[s.time, { backgroundColor: toneBg }]}>
        <AppText variant="h3" bold style={{ color: tone }}>{from}</AppText>
        <AppText variant="caption" color="textSecondary">{fromAp}</AppText>
        <View style={[s.line, { backgroundColor: tone, opacity: 0.35 }]} />
        <AppText variant="bodySmall" color="textSecondary" bold>{to}</AppText>
        <AppText variant="caption" color="textSecondary">{toAp}</AppText>
      </View>
      <View style={s.body}>
        <View style={s.head}>
          <View style={[s.badge, { backgroundColor: toneBg }]}><Icon name={TYPE_ICON[j.vehicleType] ?? 'truck'} size={22} color={tone} /></View>
          <AppText variant="h3" style={s.grow} numberOfLines={1}>{j.vehicleName}</AppText>
          <View style={[s.pill, { backgroundColor: toneBg }]}><AppText variant="caption" bold style={{ color: tone }}>{t(`assign.${j.status === 'ASSIGNED' ? 'planned' : j.status === 'STARTED' ? 'started' : 'done'}`)}</AppText></View>
        </View>
        <View style={s.where}><Icon name="map-marker" size={16} color="textSecondary" /><AppText variant="bodySmall" style={s.grow}>{j.siteName}</AppText></View>
        {j.customerName ? <View style={s.where}><Icon name="office-building" size={16} color="textSecondary" /><AppText variant="bodySmall" color="textSecondary" style={s.grow}>{j.customerName}</AppText></View> : null}
        <View style={s.foot}>
          <Avatar name={j.personName} size={26} />
          <AppText variant="bodySmall" bold style={s.grow} numberOfLines={1}>{j.personName}{j.role ? ` · ${t(`role.${j.role}`)}` : ''}</AppText>
          {j.status === 'ASSIGNED' ? (
            <Pressable accessibilityRole="button" accessibilityLabel={t('assign.editShort')} hitSlop={8} onPress={() => onEdit(j)} style={[s.pill, { backgroundColor: c.infoBg }]}>
              <AppText variant="caption" bold color="primary">{t('assign.editShort')}</AppText>
            </Pressable>
          ) : null}
          {j.status === 'ASSIGNED' ? (
            <Pressable accessibilityRole="button" accessibilityLabel={t('assign.cancel')} hitSlop={8} onPress={() => onCancel(j)} style={[s.pill, { backgroundColor: c.dangerBg }]}>
              <AppText variant="caption" bold color="danger">{t('assign.cancelShort')}</AppText>
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}
