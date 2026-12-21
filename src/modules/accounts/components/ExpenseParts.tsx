import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AmountText, AppText, Button } from '@/components/atoms';
import { ProgressBar } from '@/components/atoms/ProgressBar';
import { makeStyles } from '@/core/theme';
import { ExpenseBalance } from '@/domain/models/views';
import { monthLabel } from '../services/format';
import { Kpi, KpiRow } from './HistoryParts';

const useStyles = makeStyles(t => ({
  gap: { gap: t.spacing.sm },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
}));

export function MonthSwitch({ month, prev, next, isCurrent }: { month: string; prev: () => void; next: () => void; isCurrent: boolean }) {
  const s = useStyles();
  return (
    <View style={s.nav}>
      <Button title="‹" variant="ghost" onPress={prev} />
      <AppText variant="h3">{monthLabel(month)}</AppText>
      <Button title="›" variant="ghost" onPress={next} disabled={isCurrent} />
    </View>
  );
}

/** Received / Spent / Balance (red when negative = own money spent) + month vs limit bar (amber > 80 %, red > 100 %). */
export function BalanceCard({ b, usage, tone }: { b: ExpenseBalance; usage: number; tone: 'ok' | 'warn' | 'over' }) {
  const s = useStyles();
  const { t } = useTranslation();
  return (
    <View style={s.gap}>
      <KpiRow>
        <Kpi label={t('expense.received')}><AmountText paise={b.given} variant="h3" /></Kpi>
        <Kpi label={t('expense.spent')}><AmountText paise={b.spent} variant="h3" /></Kpi>
        <Kpi label={t('expense.balance')}><AmountText paise={b.balance} variant="h2" bold color={b.balance < 0 ? 'danger' : 'success'} /></Kpi>
      </KpiRow>
      <View style={s.row}>
        <AppText variant="caption" color="textSecondary">{t(b.mode === 'LIMIT' ? 'expense.limit' : 'expense.allowance')} <AmountText paise={b.monthlyLimit} variant="caption" /></AppText>
        <AmountText paise={b.monthSpent} variant="caption" bold color={tone === 'over' ? 'danger' : tone === 'warn' ? 'warning' : 'textPrimary'} />
      </View>
      <ProgressBar value={usage} height={10} tone={tone === 'over' ? 'danger' : tone === 'warn' ? 'warn' : 'default'} />
    </View>
  );
}
