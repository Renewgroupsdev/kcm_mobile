import React from 'react';
import { Image, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AmountText, AppText, Badge } from '@/components/atoms';
import { ProgressBar } from '@/components/atoms/ProgressBar';
import { Card, EmptyState, ErrorState, LoadingState, SectionHeader } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { makeStyles } from '@/core/theme';
import { formatDate } from '@/core/utils/date';
import { limitTone, limitUsage } from '@/domain/rules';
import { BalanceCard, MonthSwitch } from '../components/ExpenseParts';
import { useExpenseTeamViewModel, useTeamEmployeeViewModel } from '../viewmodels/useExpenseViewModels';

const useStyles = makeStyles(t => ({
  gap: { gap: t.spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  thumb: { width: 40, height: 40, borderRadius: 6 },
}));
const TONE = { SUBMITTED: 'info', VERIFIED: 'success', REJECTED: 'danger' } as const;

/** accounts.expense.team - MD / chief accountant: per-employee given, spent, balance and month vs limit. */
export function ExpenseTeamScreen() {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useExpenseTeamViewModel();
  return (
    <ScreenContainer title={t('expense.team')} refreshing={vm.refreshing} onRefresh={vm.refetch}>
      <View style={s.gap}>
        <MonthSwitch month={vm.month} prev={vm.prev} next={vm.next} isCurrent={vm.isCurrent} />
        {vm.loading ? <LoadingState /> : vm.error ? <ErrorState onRetry={vm.refetch} /> : vm.rows.length === 0 ? <EmptyState icon="account-group" title={t('expense.none')} /> : vm.rows.map(r => {
          const tone = limitTone(limitUsage(r.monthSpent, r.monthlyLimit));
          return (
            <Card key={r.employeeId} onPress={() => vm.open(r.employeeId)}>
              <View style={s.row}><AppText variant="h3">{r.name}</AppText><AmountText paise={r.balance} bold color={r.balance < 0 ? 'danger' : 'success'} /></View>
              <AppText variant="caption" color="textSecondary">{r.designation}</AppText>
              <View style={s.row}><AppText variant="caption">{t('expense.received')}</AppText><AmountText paise={r.given} variant="caption" /></View>
              <View style={s.row}><AppText variant="caption">{t('expense.spent')}</AppText><AmountText paise={r.spent} variant="caption" /></View>
              <View style={s.row}><AppText variant="caption">{t('expense.thisMonth')}</AppText><AmountText paise={r.monthSpent} variant="caption" color={tone === 'over' ? 'danger' : 'textPrimary'} /></View>
              <ProgressBar value={limitUsage(r.monthSpent, r.monthlyLimit)} tone={tone === 'over' ? 'danger' : tone === 'warn' ? 'warn' : 'default'} />
            </Card>
          );
        })}
      </View>
    </ScreenContainer>
  );
}

/** accounts.expense.team.employee - read-only list of one employee's entries. */
export function ExpenseTeamEmployeeScreen({ route }: { route: { params: { employeeId: string } } }) {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useTeamEmployeeViewModel(route.params.employeeId);
  const d = vm.data;
  return (
    <ScreenContainer title={d?.employee.name ?? t('expense.team')} subtitle={d?.employee.designation} onBack={vm.goBack}>
      <View style={s.gap}>
        <MonthSwitch month={vm.month} prev={vm.prev} next={vm.next} isCurrent={vm.isCurrent} />
        {vm.loading ? <LoadingState /> : vm.error || !d ? <ErrorState onRetry={vm.refetch} /> : (<>
          <BalanceCard b={d.balance} usage={vm.usage} tone={vm.tone} />
          <SectionHeader title={t('expense.spent')} />
          {d.expenses.length === 0 ? <EmptyState icon="receipt-text-outline" title={t('expense.none')} /> : d.expenses.map(e => (
            <Card key={e.id}>
              <View style={s.row}>
                <View style={{ flex: 1 }}>
                  <AppText variant="h3">{e.category === 'OTHER' && e.categoryOther ? e.categoryOther : t(`master.expense.${e.category.toLowerCase().replace(/_(\w)/g, (_m, c: string) => c.toUpperCase())}`, { defaultValue: e.category })}</AppText>
                  <AppText variant="caption" color="textSecondary">{formatDate(e.date)}{e.remark ? ` · ${e.remark}` : ''}</AppText>
                </View>
                {e.billPhoto ? <Image source={{ uri: e.billPhoto.uri }} style={s.thumb} /> : null}
                <View><AmountText paise={e.amount} bold /><Badge label={t(`expense.status.${e.status}`)} tone={TONE[e.status]} /></View>
              </View>
            </Card>
          ))}
        </>)}
      </View>
    </ScreenContainer>
  );
}
