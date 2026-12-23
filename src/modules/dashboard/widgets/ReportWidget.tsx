import React from 'react';
import { View } from 'react-native';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { AmountText, AppText, Icon, IconName } from '@/components/atoms';
import { ProgressBar } from '@/components/atoms/ProgressBar';
import { makeStyles, useTheme } from '@/core/theme';
import { limitTone, limitUsage } from '@/domain/rules';
import { ReportData } from '../viewmodels/widgetData';

const useStyles = makeStyles(t => ({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: t.spacing.md },
  month: { paddingHorizontal: t.spacing.md, paddingVertical: 4, borderRadius: t.radius.pill, backgroundColor: t.colors.surfaceAlt },
  tiles: { flexDirection: 'row', gap: t.spacing.sm },
  tile: { flex: 1, borderRadius: 20, padding: t.spacing.md, gap: 2 },
  badge: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  money: { marginTop: t.spacing.md, borderRadius: 20, padding: t.spacing.md, backgroundColor: t.colors.surfaceAlt, gap: t.spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  overall: { marginTop: t.spacing.sm },
}));

/** "My report": this month's work (days / hours / overtime), overall work, and the expense balance with the month's limit bar. */
export function ReportWidget({ data }: { data: ReportData }) {
  const s = useStyles();
  const { t } = useTranslation();
  const c = useTheme().colors;
  const e = data.expense;
  const usage = limitUsage(e.monthSpent, e.monthlyLimit);
  const tone = limitTone(usage);
  const tiles: { icon: IconName; label: string; value: string; fg: string; bg: string }[] = data.work ? [
    { icon: 'calendar-check', label: t('dash.daysWorked'), value: String(data.work.days), fg: c.info, bg: c.infoBg },
    { icon: 'clock-outline', label: t('dash.hoursWorked'), value: String(data.work.hours), fg: c.success, bg: c.successBg },
    { icon: 'clock-plus-outline', label: t('dash.overtime'), value: String(data.work.overtime), fg: c.warning, bg: c.warningBg },
  ] : [];
  return (
    <View>
      <View style={s.head}>
        <AppText variant="h3">{t('dash.myReport')}</AppText>
        <View style={s.month}><AppText variant="caption" bold color="textSecondary">{dayjs(`${data.month}-01`).format('MMM YYYY')}</AppText></View>
      </View>
      {tiles.length ? (
        <View style={s.tiles}>
          {tiles.map(x => (
            <View key={x.label} style={[s.tile, { backgroundColor: x.bg }]}>
              <View style={[s.badge, { backgroundColor: c.surface }]}><Icon name={x.icon} size={18} color={x.fg} /></View>
              <AppText variant="h1" tabular style={{ color: x.fg }}>{x.value}</AppText>
              <AppText variant="caption" color="textSecondary" numberOfLines={1}>{x.label}</AppText>
            </View>
          ))}
        </View>
      ) : null}
      {data.work ? <AppText variant="caption" color="textSecondary" style={s.overall}>{t('dash.overall', { days: data.work.totalDays, hours: data.work.totalHours })}</AppText> : null}
      <View style={s.money}>
        <View style={s.row}>
          <View>
            <AppText variant="caption" color="textSecondary">{t('dash.expenseBalance')}</AppText>
            <AmountText paise={e.balance} variant="h1" bold color={e.balance < 0 ? 'danger' : 'success'} />
          </View>
          <View>
            <AppText variant="caption" color="textSecondary" align="right">{t('expense.received')} / {t('expense.spent')}</AppText>
            <AppText variant="bodySmall" align="right"><AmountText paise={e.given} variant="bodySmall" /> / <AmountText paise={e.spent} variant="bodySmall" /></AppText>
          </View>
        </View>
        <ProgressBar value={usage} height={8} tone={tone === 'over' ? 'danger' : tone === 'warn' ? 'warn' : 'default'} />
        <View style={s.row}>
          <AppText variant="caption" color="textSecondary">{t('dash.monthSpent')}</AppText>
          <AppText variant="caption" bold><AmountText paise={e.monthSpent} variant="caption" bold /> / <AmountText paise={e.monthlyLimit} variant="caption" /></AppText>
        </View>
      </View>
    </View>
  );
}
