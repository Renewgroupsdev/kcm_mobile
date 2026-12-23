import React from 'react';
import { Pressable, View } from 'react-native';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { AmountText, AppText, Avatar, Icon } from '@/components/atoms';
import { ProgressBar } from '@/components/atoms/ProgressBar';
import { makeStyles, useTheme } from '@/core/theme';
import { SpendPeriod, SpendShare } from '@/domain/rules';
import { CATEGORY_ICON } from './ExpenseRows';

const CHART_H = 120;

const useStyles = makeStyles(t => ({
  pill: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: t.spacing.xs, borderRadius: t.radius.pill, paddingHorizontal: t.spacing.xs, ...t.elevation.card },
  pillText: { minWidth: 170, textAlign: 'center' },
  hero: { borderRadius: 24, padding: t.spacing.lg, gap: t.spacing.md, ...t.elevation.card },
  tiles: { flexDirection: 'row', gap: t.spacing.sm },
  tile: { flex: 1, borderRadius: 16, paddingVertical: t.spacing.sm, paddingHorizontal: t.spacing.md, backgroundColor: 'rgba(255,255,255,0.14)', gap: 2 },
  card: { borderRadius: 20, padding: t.spacing.md, ...t.elevation.card },
  bars: { height: CHART_H, flexDirection: 'row', alignItems: 'flex-end', gap: 3 },
  col: { flex: 1, height: CHART_H, justifyContent: 'flex-end', alignItems: 'center' },
  bar: { width: '100%', borderRadius: 6 },
  axis: { flexDirection: 'row', gap: 3, marginTop: 6 },
  axisText: { flex: 1, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.md },
  badge: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1, minWidth: 60, gap: 4 },
  list: { gap: t.spacing.md },
}));

export interface SummaryTile { label: string; paise?: number; text?: string }

/** One bar per day. The tallest is highlighted; tap a bar to open that day. */
export function TrendChart({ data, mode, onPick, bare }: { data: { date: string; total: number }[]; mode: SpendPeriod; onPick: (date: string) => void; bare?: boolean }) {
  const s = useStyles();
  const { t } = useTranslation();
  const c = useTheme().colors;
  const max = Math.max(1, ...data.map(d => d.total));
  const top = data.find(d => d.total === max && d.total > 0);
  return (
    <View style={bare ? undefined : [s.card, { backgroundColor: c.surface }]}>
      <View style={s.row}>
        <View style={s.grow}>{bare ? null : <AppText bold>{t('spend.trend')}</AppText>}</View>
        {top ? <AppText variant="caption" color="textSecondary">{t('spend.highest')}: <AmountText paise={top.total} variant="caption" bold /></AppText> : null}
      </View>
      <View style={[s.bars, { marginTop: 12 }]}>
        {data.map(d => (
          <Pressable key={d.date} accessibilityRole="button" accessibilityLabel={`${dayjs(d.date).format('D MMM')} ${d.total / 100}`} onPress={() => onPick(d.date)} style={s.col}>
            <View style={[s.bar, { height: d.total ? Math.max(6, (d.total / max) * CHART_H) : 3, backgroundColor: d === top ? c.accent : d.total ? c.primary : c.border, opacity: d === top || !d.total ? 1 : 0.55 }]} />
          </Pressable>
        ))}
      </View>
      <View style={s.axis}>
        {data.map((d, i) => (
          <AppText key={d.date} variant="caption" color="textMuted" style={s.axisText} numberOfLines={1}>
            {mode === 'WEEK' ? dayjs(d.date).format('dd') : i === 0 || (i + 1) % 5 === 0 ? dayjs(d.date).format('D') : ''}
          </AppText>
        ))}
      </View>
    </View>
  );
}

/** Rows with a share bar: by category (icon) or by person (avatar). */
export function BreakdownCard({ rows, nameOf, person, selected, onSelect }: { rows: SpendShare[]; nameOf: (key: string) => string; person?: boolean; selected?: string | null; onSelect?: (key: string) => void }) {
  const s = useStyles();
  const { t } = useTranslation();
  const c = useTheme().colors;
  const tints = [c.infoBg, c.successBg, c.warningBg, c.dangerBg];
  const fgs = ['info', 'success', 'warning', 'danger'] as const;
  return (
    <View style={[s.card, s.list, { backgroundColor: c.surface }]}>
      {rows.map((r, i) => (
        <Pressable key={r.key} accessibilityRole="button" accessibilityState={{ selected: selected === r.key }} disabled={!onSelect} onPress={() => onSelect?.(r.key)} style={[s.row, { opacity: selected && selected !== r.key ? 0.4 : 1 }]}>
          {person ? <Avatar name={r.key} size={40} /> : <View style={[s.badge, { backgroundColor: tints[i % 4] }]}><Icon name={(CATEGORY_ICON[r.key] ?? 'receipt-text') as never} size={20} color={fgs[i % 4]} /></View>}
          <View style={s.grow}>
            <View style={s.row}>
              <View style={s.grow}><AppText bold numberOfLines={1}>{nameOf(r.key)}</AppText></View>
              <AmountText paise={r.total} bold />
            </View>
            <ProgressBar value={r.share} height={6} />
            <AppText variant="caption" color="textSecondary">{t('spend.share', { count: r.count, pct: Math.round(r.share * 100) })}</AppText>
          </View>
        </Pressable>
      ))}
    </View>
  );
}
