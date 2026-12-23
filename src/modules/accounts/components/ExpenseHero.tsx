import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AmountText, AppText, Button } from '@/components/atoms';
import { ProgressBar } from '@/components/atoms/ProgressBar';
import { AmountField, SelectField } from '@/components/inputs';
import { BottomSheet } from '@/components/molecules';
import { makeStyles, useTheme } from '@/core/theme';
import { ExpenseBalance } from '@/domain/models/views';

const useStyles = makeStyles(t => ({
  hero: { borderRadius: 24, padding: t.spacing.lg, gap: t.spacing.md, ...t.elevation.card },
  stats: { flexDirection: 'row', gap: t.spacing.sm },
  stat: { flex: 1, borderRadius: 16, paddingVertical: t.spacing.sm, paddingHorizontal: t.spacing.md, backgroundColor: 'rgba(255,255,255,0.14)', gap: 2 },
  limit: { flexDirection: 'row', justifyContent: 'space-between' },
  sheet: { gap: t.spacing.md, paddingBottom: t.spacing.md },
}));

export interface ExpenseHeroProps { b: ExpenseBalance; usage: number; tone: 'ok' | 'warn' | 'over'; showStaff: boolean; showLimit?: boolean }

/** "In hand" = received - spent - paid out for staff. One big number, three small ones, and the month limit. */
export function ExpenseHero({ b, usage, tone, showStaff, showLimit = true }: ExpenseHeroProps) {
  const s = useStyles();
  const { t } = useTranslation();
  const c = useTheme().colors;
  const soft = { color: 'rgba(255,255,255,0.78)' };
  const stats = [
    { label: t('expense.received'), value: b.given },
    { label: t('expense.spent'), value: b.spent },
    ...(showStaff ? [{ label: t('expense.paidStaff'), value: b.staffGiven }] : []),
  ];
  return (
    <View style={[s.hero, { backgroundColor: c.primary }]}>
      <View>
        <AppText variant="bodySmall" style={soft}>{t('expense.inHand')}</AppText>
        <AmountText paise={b.balance} variant="h1" bold color={b.balance < 0 ? 'dangerBg' : 'primaryContrast'} />
      </View>
      <View style={s.stats}>
        {stats.map(x => (
          <View key={x.label} style={s.stat}>
            <AppText variant="caption" style={soft} numberOfLines={1}>{x.label}</AppText>
            <AmountText paise={x.value} variant="bodySmall" bold color="primaryContrast" />
          </View>
        ))}
      </View>
      {showLimit ? (
        <>
      <View style={s.limit}>
        <AppText variant="caption" style={soft}>{t(b.mode === 'LIMIT' ? 'expense.limit' : 'expense.allowance')} <AmountText paise={b.monthlyLimit} variant="caption" color="primaryContrast" /></AppText>
        <AmountText paise={b.monthSpent} variant="caption" bold color={tone === 'over' ? 'dangerBg' : 'primaryContrast'} />
      </View>
      <ProgressBar value={usage} height={8} tone={tone === 'over' ? 'danger' : tone === 'warn' ? 'warn' : 'default'} />
        </>
      ) : null}
    </View>
  );
}

export interface ReceiveSheetProps {
  visible: boolean; onClose: () => void; amount?: number; onAmount: (v?: number) => void; givenBy: string; onGiver: (v: string) => void;
  options: { value: string; label: string }[]; error: string | null; saving: boolean; onSubmit: () => void;
}

/** Money received from management. */
export function ReceiveMoneySheet({ visible, onClose, amount, onAmount, givenBy, onGiver, options, error, saving, onSubmit }: ReceiveSheetProps) {
  const s = useStyles();
  const { t } = useTranslation();
  return (
    <BottomSheet visible={visible} onClose={onClose} title={t('expense.receiveTitle')}>
      <View style={s.sheet}>
        <AmountField label={t('expense.receiveAmount')} value={amount} onChange={onAmount} />
        <SelectField label={t('expense.receiveFrom')} placeholder={t('expense.pickGiver')} options={options} value={givenBy} onChange={onGiver} />
        {error ? <AppText color="danger">{error}</AppText> : null}
        <Button title={t('expense.receiveSave')} leftIcon="cash-plus" onPress={onSubmit} loading={saving} fullWidth />
      </View>
    </BottomSheet>
  );
}
