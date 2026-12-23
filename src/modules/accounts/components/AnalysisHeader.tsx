import React, { useState } from 'react';
import dayjs from 'dayjs';
import { istDate } from '@/core/utils/date';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AmountText, AppText, Icon } from '@/components/atoms';
import { IconName } from '@/components/atoms/Icon';
import { BottomSheet, ListItem } from '@/components/molecules';
import { makeStyles, useTheme } from '@/core/theme';
import { SpendPeriod } from '@/domain/rules';
import { SpendWho } from '../viewmodels/useExpenseAnalysisViewModel';
import { SummaryTile, TrendChart } from './AnalysisParts';

const useStyles = makeStyles(t => ({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tabs: { flexDirection: 'row', gap: t.spacing.lg },
  tab: { paddingVertical: t.spacing.sm, borderBottomWidth: 3 },
  who: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingLeft: 10, paddingRight: 8, borderRadius: 18, borderWidth: 1 },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  navBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  mid: { alignItems: 'center', flex: 1 },
  card: { borderRadius: 24, padding: t.spacing.lg, gap: t.spacing.md, ...t.elevation.card },
  strip: { flexDirection: 'row', gap: 6 },
  dayChip: { flex: 1, height: 62, borderRadius: 18, alignItems: 'center', justifyContent: 'center', gap: 2 },
  today: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 4, height: 30, paddingHorizontal: 12, borderRadius: 15 },
  delta: { flexDirection: 'row', alignItems: 'center', gap: 2, borderRadius: 12, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start' },
  totalRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  stats: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: t.spacing.sm },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 5 },
  gap: { gap: t.spacing.md },
}));

export interface AnalysisHeaderProps {
  title: string; range: string;
  mode: SpendPeriod; onMode: (m: SpendPeriod) => void;
  prev: () => void; next: () => void; isCurrent: boolean;
  total: number; count: number; tiles: SummaryTile[];
  perDay: { date: string; total: number }[]; onPick: (date: string) => void;
  change?: number; anchor: string; onToday: () => void; onDay: (date: string) => void;
  canStaff: boolean; who: SpendWho; onWho: (w: SpendWho) => void;
}

/** Light top: text tabs (Day / Week / Month) + a "for whom" pill, a plain period navigator, and one white card with the total, small facts and the trend bars. */
export function AnalysisHeader(p: AnalysisHeaderProps) {
  const s = useStyles();
  const { t } = useTranslation();
  const c = useTheme().colors;
  const [sheet, setSheet] = useState(false);
  const periods: { key: SpendPeriod; label: string }[] = [{ key: 'DAY', label: t('spend.day') }, { key: 'WEEK', label: t('spend.week') }, { key: 'MONTH', label: t('spend.month') }];
  const whos: { key: SpendWho; label: string; sub: string; icon: IconName }[] = [
    { key: 'ME', label: t('spend.myself'), sub: t('spend.myselfSub'), icon: 'account' },
    { key: 'STAFF', label: t('spend.staff'), sub: t('spend.staffSub'), icon: 'account-group' },
    { key: 'ALL', label: t('spend.all'), sub: t('spend.allSub'), icon: 'layers-outline' },
  ];
  const current = whos.find(w => w.key === p.who) ?? whos[0];
  const fgs = ['info', 'warning', 'success'] as const;
  return (
    <View style={s.gap}>
      <View style={s.bar}>
        <View style={s.tabs}>
          {periods.map(x => (
            <Pressable key={x.key} accessibilityRole="button" accessibilityState={{ selected: p.mode === x.key }} onPress={() => p.onMode(x.key)} style={[s.tab, { borderBottomColor: p.mode === x.key ? c.accent : 'transparent' }]}>
              <AppText bold={p.mode === x.key} color={p.mode === x.key ? 'textPrimary' : 'textMuted'}>{x.label}</AppText>
            </Pressable>
          ))}
        </View>
        {p.canStaff ? (
          <Pressable accessibilityRole="button" accessibilityLabel={t('spend.forWhom')} onPress={() => setSheet(true)} style={[s.who, { borderColor: c.border, backgroundColor: c.surface }]}>
            <Icon name={current.icon} size={16} color="primary" />
            <AppText variant="bodySmall" bold>{current.label}</AppText>
            <Icon name="chevron-down" size={18} color="textSecondary" />
          </Pressable>
        ) : null}
      </View>

      <View style={s.nav}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('action.back')} onPress={p.prev} style={[s.navBtn, { backgroundColor: c.surface }]}><Icon name="chevron-left" size={24} color="textPrimary" /></Pressable>
        <View style={s.mid}>
          <AppText variant="h3" bold>{p.title}</AppText>
          <AppText variant="caption" color="textSecondary">{p.range}</AppText>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={t('action.next')} disabled={p.isCurrent} onPress={p.next} style={[s.navBtn, { backgroundColor: c.surface, opacity: p.isCurrent ? 0.35 : 1 }]}><Icon name="chevron-right" size={24} color="textPrimary" /></Pressable>
      </View>

      {p.mode === 'DAY' ? (
        <View style={s.strip}>
          {Array.from({ length: 7 }, (_, i) => dayjs(p.anchor).subtract((dayjs(p.anchor).day() + 6) % 7, 'day').add(i, 'day')).map(d => {
            const date = d.format('YYYY-MM-DD');
            const on = date === p.anchor;
            const future = date > istDate();
            return (
              <Pressable key={date} accessibilityRole="button" accessibilityState={{ selected: on }} disabled={future} onPress={() => p.onDay(date)} style={[s.dayChip, { backgroundColor: on ? c.primary : c.surface, opacity: future ? 0.35 : 1 }]}>
                <AppText variant="caption" style={{ color: on ? 'rgba(255,255,255,0.8)' : c.textMuted }}>{d.format('dd')}</AppText>
                <AppText bold style={{ color: on ? c.primaryContrast : c.textPrimary }}>{d.format('D')}</AppText>
              </Pressable>
            );
          })}
        </View>
      ) : null}
      {!p.isCurrent ? (
        <Pressable accessibilityRole="button" onPress={p.onToday} style={[s.today, { backgroundColor: c.infoBg }]}>
          <Icon name="calendar-today" size={16} color="info" />
          <AppText variant="caption" bold color="info">{t('spend.jumpToday')}</AppText>
        </Pressable>
      ) : null}

      <View style={[s.card, { backgroundColor: c.surface }]}>
        <View style={s.totalRow}>
          <View>
            <AppText variant="bodySmall" color="textSecondary">{t('spend.total')} · {t('spend.entriesCount', { count: p.count })}</AppText>
            <AmountText paise={p.total} variant="display" bold />
          </View>
          {p.change !== undefined ? (
            <View style={[s.delta, { backgroundColor: p.change > 0 ? c.dangerBg : c.successBg }]}>
              <Icon name={p.change > 0 ? 'arrow-up' : 'arrow-down'} size={14} color={p.change > 0 ? 'danger' : 'success'} />
              <AppText variant="caption" bold color={p.change > 0 ? 'danger' : 'success'}>{Math.abs(Math.round(p.change * 100))}%</AppText>
            </View>
          ) : null}
        </View>
        {p.change !== undefined ? <AppText variant="caption" color="textSecondary">{t(p.change > 0 ? 'spend.moreThan' : 'spend.lessThan', { prev: t(p.mode === 'DAY' ? 'spend.prevDay' : p.mode === 'WEEK' ? 'spend.prevWeek' : 'spend.prevMonth') })}</AppText> : null}
        <View style={s.stats}>
          {p.tiles.filter(x => x.paise !== undefined).map((x, i) => (
            <View key={x.label} style={[s.stat, { backgroundColor: i === 0 ? c.infoBg : c.successBg }]}>
              <AppText variant="caption" color="textSecondary">{x.label}</AppText>
              <AmountText paise={x.paise ?? 0} variant="caption" bold />
            </View>
          ))}
        </View>
        {p.mode !== 'DAY' ? <TrendChart bare data={p.perDay} mode={p.mode} onPick={p.onPick} /> : null}
      </View>

      <BottomSheet visible={sheet} onClose={() => setSheet(false)} title={t('spend.forWhom')}>
        {whos.map((w, i) => (
          <ListItem key={w.key} title={w.label} subtitle={w.sub} leftIcon={w.icon} onPress={() => { p.onWho(w.key); setSheet(false); }} right={p.who === w.key ? <Icon name="check-circle" size={24} color={fgs[i]} /> : undefined} />
        ))}
      </BottomSheet>
    </View>
  );
}
