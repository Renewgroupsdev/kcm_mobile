import React, { ReactNode, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import dayjs from 'dayjs';
import { makeStyles, useTheme } from '@/core/theme';
import { istDate } from '@/core/utils/date';
import { AppText } from '../atoms/AppText';
import { Icon } from '../atoms/Icon';

export interface WeekStripProps {
  /** Selected day, YYYY-MM-DD. */
  selected: string;
  onSelect: (date: string) => void;
  /** Last selectable day (default today): later days are dimmed and cannot be picked. */
  maxDate?: string;
  /** Optional dot colour under a day, e.g. attendance status. */
  marks?: Record<string, string>;
  /** Slot at the right of the month title (e.g. a Weekly / Monthly switch). */
  right?: ReactNode;
}

const FMT = 'YYYY-MM-DD';
const mondayOf = (d: string): dayjs.Dayjs => { const x = dayjs(d); return x.subtract((x.day() + 6) % 7, 'day'); };

const useStyles = makeStyles(t => ({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: t.spacing.md },
  title: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  nav: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm },
  row: { flexDirection: 'row', gap: 6 },
  day: { flex: 1, height: 80, borderRadius: 30, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'transparent' },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: 4 },
}));

/** Month title + one week (Mon..Sun) of rounded day pills; chevrons move week by week. Never goes past `maxDate`. */
export function WeekStrip({ selected, onSelect, maxDate, marks, right }: WeekStripProps) {
  const s = useStyles();
  const c = useTheme().colors;
  const max = maxDate ?? istDate();
  const [start, setStart] = useState(() => mondayOf(selected));
  useEffect(() => setStart(mondayOf(selected)), [selected]);
  const days = Array.from({ length: 7 }, (_, i) => start.add(i, 'day'));
  const nextOk = start.add(7, 'day').format(FMT) <= max;
  return (
    <View>
      <View style={s.head}>
        <Pressable style={s.title} onPress={() => { setStart(mondayOf(max)); onSelect(max); }} accessibilityRole="button" accessibilityLabel={start.format('MMMM YYYY')}>
          <AppText variant="h3">{days[3].format('MMMM YYYY')}</AppText>
          <Icon name="menu-down" size={22} />
        </Pressable>
        <View style={s.nav}>
          <Pressable onPress={() => setStart(start.subtract(7, 'day'))} hitSlop={10} accessibilityRole="button" accessibilityLabel="previous week"><Icon name="chevron-left" size={24} /></Pressable>
          <Pressable onPress={() => nextOk && setStart(start.add(7, 'day'))} hitSlop={10} disabled={!nextOk} accessibilityRole="button" accessibilityLabel="next week" style={{ opacity: nextOk ? 1 : 0.3 }}><Icon name="chevron-right" size={24} /></Pressable>
          {right}
        </View>
      </View>
      <View style={s.row} accessibilityRole="tablist">
        {days.map(d => {
          const key = d.format(FMT);
          const on = key === selected;
          const future = key > max;
          const fg = on ? c.primaryContrast : c.textPrimary;
          return (
            <Pressable
              key={key} disabled={future} onPress={() => onSelect(key)} accessibilityRole="tab" accessibilityState={{ selected: on, disabled: future }}
              style={[s.day, { backgroundColor: on ? c.primary : c.surface, opacity: future ? 0.35 : 1, borderColor: key === istDate() && !on ? c.accent : 'transparent' }]}>
              <AppText variant="caption" style={{ color: on ? c.primaryContrast : c.textSecondary }}>{d.format('ddd')}</AppText>
              <AppText variant="h2" tabular style={{ color: fg }}>{d.format('DD')}</AppText>
              <View style={[s.dot, { backgroundColor: marks?.[key] ?? 'transparent' }]} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
