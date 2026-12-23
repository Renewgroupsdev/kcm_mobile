import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { IconButton } from '@/components/atoms';
import { navigateTo, SCREEN } from '@/core/navigation';
import { ConfirmDialog, EmptyState, ErrorState, LoadingState, TabBarTop } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { makeStyles } from '@/core/theme';
import { ExpenseFabs } from '../components/ExpenseFabs';
import { ExpenseHero, ReceiveMoneySheet } from '../components/ExpenseHero';
import { DayCard, MonthPill, ReceivedCard, StaffSummary } from '../components/ExpenseRows';
import { useReceiveMoneyViewModel } from '../viewmodels/useReceiveMoneyViewModel';
import { canEditExpense, useExpenseListViewModel } from '../viewmodels/useExpenseViewModels';

const useStyles = makeStyles(t => ({
  gap: { gap: t.spacing.md },
  root: { flex: 1 },
  space: { height: 130 },
}));

/** accounts.expense.list - tabs (spent | received | for staff), summary card, month, entries by day. */
export function ExpenseListScreen({ route }: { route?: { params?: { staff?: boolean; employeeId?: string } } }) {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useExpenseListViewModel(route?.params);
  const rcv = useReceiveMoneyViewModel();
  const categoryName = (cat: string) => t(`master.expense.${cat.toLowerCase().replace(/_(\w)/g, (_m, ch: string) => ch.toUpperCase())}`, { defaultValue: cat });
  const tabs = [
    { key: 'spent', label: t(vm.canStaff ? 'expense.tabMine' : 'expense.spent') },
    { key: 'received', label: t('expense.received') },
    ...(vm.canStaff ? [{ key: 'staff', label: t('expense.tabStaff') }] : []),
  ];
  const all = vm.groups.flatMap(g => g.items).filter(e => e.status !== 'REJECTED');
  const showEntries = vm.proxy || vm.segment === 'spent';
  return (
    <View style={s.root}>
    <ScreenContainer title={t('nav.expenses')} refreshing={vm.refreshing} onRefresh={vm.refetch} headerRight={<IconButton icon="chart-box-outline" accessibilityLabel={t('spend.title')} color="primaryContrast" onPress={() => navigateTo(SCREEN.expenseAnalysis)} />}>
      <View style={s.gap}>
        <TabBarTop tabs={tabs} activeKey={vm.tab} onChange={vm.setTab} />
        {vm.proxy ? <StaffSummary total={all.reduce((x, e) => x + e.amount, 0)} entries={all.length} people={new Set(all.map(e => e.employeeId)).size} />
          : vm.balance ? <ExpenseHero b={vm.balance} usage={vm.usage} tone={vm.tone} showStaff={vm.canStaff} showLimit={!vm.canStaff} /> : null}
        <MonthPill month={vm.month} prev={vm.prev} next={vm.next} isCurrent={vm.isCurrent} />
        {vm.loading ? <LoadingState /> : vm.error ? <ErrorState onRetry={vm.refetch} /> : showEntries ? (
          vm.groups.length === 0 ? <EmptyState icon="receipt-text-outline" title={t('expense.none')} /> : vm.groups.map(g => (
            <DayCard key={g.date} date={g.date} total={g.total} items={g.items} staffView={vm.proxy} onEdit={vm.edit} onDelete={vm.askDelete} canEdit={canEditExpense} categoryName={categoryName} />
          ))
        ) : vm.advances.length === 0 ? <EmptyState icon="cash-plus" title={t('expense.noAdvances')} /> : <ReceivedCard rows={vm.advances} />}
        <View style={s.space} />
      </View>
      <ReceiveMoneySheet visible={rcv.open} onClose={rcv.close} amount={rcv.amount} onAmount={rcv.setAmount} givenBy={rcv.givenBy} onGiver={rcv.setGivenBy} options={rcv.options} error={rcv.error} saving={rcv.saving} onSubmit={rcv.submit} />
      <ConfirmDialog visible={!!vm.toDelete} title={t('expense.deleteTitle')} message={t('expense.deleteMsg')} confirmLabel={t('expense.delete')} onConfirm={vm.confirmDelete} onCancel={vm.cancelDelete} loading={vm.deleting} destructive />
    </ScreenContainer>
    <ExpenseFabs addLabel={t(vm.proxy ? 'expense.addForStaff' : 'nav.addExpense')} onAdd={vm.add} extraLabel={rcv.can && !vm.proxy ? t('expense.receivedMoney') : undefined} onExtra={rcv.show} />
    </View>
  );
}
