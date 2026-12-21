import React from 'react';
import { Pressable, View } from 'react-native';
import dayjs, { Dayjs } from 'dayjs';
import { AppText, IconButton } from '@/components/atoms';
import { makeStyles, useTheme } from '@/core/theme';

const useStyles = makeStyles(t => ({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: t.radius.sm },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: 2 },
}));

export interface MonthCalendarProps {
  month: Dayjs;
  /** IST date (YYYY-MM-DD) -> number of due items. */
  dots: Record<string, number>;
  selected: string | null;
  onSelect: (date: string) => void;
  onPrev: () => void;
  onNext: () => void;
}

/** Simple month grid with a dot on days that have something due (no calendar library). */
export function MonthCalendar({ month, dots, selected, onSelect, onPrev, onNext }: MonthCalendarProps) {
  const s = useStyles();
  const c = useTheme().colors;
  const lead = month.startOf('month').day();
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: month.daysInMonth() }, (_, i) => month.date(i + 1).format('YYYY-MM-DD'))];
  const today = dayjs().format('YYYY-MM-DD');
  return (
    <View>
      <View style={s.head}>
        <IconButton icon="chevron-left" accessibilityLabel="Previous month" onPress={onPrev} />
        <AppText variant="h3">{month.format('MMMM YYYY')}</AppText>
        <IconButton icon="chevron-right" accessibilityLabel="Next month" onPress={onNext} />
      </View>
      <View style={s.grid}>
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
          <View key={`h${i}`} style={s.cell}><AppText variant="caption" color="textMuted">{d}</AppText></View>
        ))}
        {cells.map((d, i) => d == null ? <View key={`e${i}`} style={s.cell} /> : (
          <Pressable key={d} accessibilityRole="button" accessibilityLabel={d} onPress={() => onSelect(d)}
            style={[s.cell, d === selected && { backgroundColor: c.infoBg }, d === today && { borderWidth: 1, borderColor: c.primary }]}>
            <AppText variant="body">{Number(d.slice(8))}</AppText>
            {dots[d] ? <View testID={`dot-${d}`} style={[s.dot, { backgroundColor: c.danger }]} /> : <View style={s.dot} />}
          </Pressable>
        ))}
      </View>
    </View>
  );
}
