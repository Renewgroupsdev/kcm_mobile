import React from 'react';
import { Image, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AmountText, AppText, Badge, Button, Icon } from '@/components/atoms';
import { Card, ConfirmDialog, EmptyState, ErrorState, LoadingState, SectionHeader, TabBarTop } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { makeStyles } from '@/core/theme';
import { formatDate } from '@/core/utils/date';
import { BalanceCard, MonthSwitch } from '../components/ExpenseParts';
import { canEditExpense, ExpenseSegment, useExpenseListViewModel } from '../viewmodels/useExpenseViewModels';

const ICON: Record<string, string> = { FOOD: 'food', ROOM: 'bed', TRAVEL: 'bus', TOLL: 'boom-gate', DIESEL: 'gas-station', REPAIR: 'wrench', SPARE_PARTS: 'cog', LOADING: 'forklift', PHONE: 'cellphone', OTHER: 'dots-horizontal' };
const TONE = { SUBMITTED: 'info', VERIFIED: 'success', REJECTED: 'danger' } as const;

const useStyles = makeStyles(t => ({
  gap: { gap: t.spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm },
  grow: { flex: 1 },
  thumb: { width: 40, height: 40, borderRadius: 6 },
  actions: { flexDirection: 'row', gap: t.spacing.sm, marginTop: t.spacing.xs },
}));

/** accounts.expense.list - "Expenses": balance card, month, spent entries by day | received advances. */
export function ExpenseListScreen() {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useExpenseListViewModel();
  return (
    <ScreenContainer title={t('nav.expenses')} refreshing={vm.refreshing} onRefresh={vm.refetch} footer={<Button title={t('nav.addExpense')} leftIcon="plus" onPress={vm.add} fullWidth />}>
      <View style={s.gap}>
        {vm.balance ? <BalanceCard b={vm.balance} usage={vm.usage} tone={vm.tone} /> : null}
        <MonthSwitch month={vm.month} prev={vm.prev} next={vm.next} isCurrent={vm.isCurrent} />
        <TabBarTop tabs={[{ key: 'spent', label: t('expense.spent') }, { key: 'received', label: t('expense.received') }]} activeKey={vm.segment} onChange={k => vm.setSegment(k as ExpenseSegment)} />
        {vm.loading ? <LoadingState /> : vm.error ? <ErrorState onRetry={vm.refetch} /> : vm.segment === 'spent' ? (
          vm.groups.length === 0 ? <EmptyState icon="receipt-text-outline" title={t('expense.none')} /> : vm.groups.map(g => (
            <View key={g.date} style={s.gap}>
              <SectionHeader title={`${formatDate(g.date)} · ₹${g.total / 100}`} />
              {g.items.map(e => (
                <Card key={e.id}>
                  <View style={s.row}>
                    <Icon name={(ICON[e.category] ?? 'receipt-text') as never} size={24} />
                    <View style={s.grow}>
                      <AppText variant="h3">{t(`master.expense.${e.category.toLowerCase().replace(/_(\w)/g, (_m, c: string) => c.toUpperCase())}`, { defaultValue: e.category })}</AppText>
                      {e.vehicleId || e.siteId ? <AppText variant="caption" color="textSecondary">{[e.vehicleId, e.siteId].filter(Boolean).join(' · ')}</AppText> : null}
                      {e.remark ? <AppText variant="caption" color="textSecondary" numberOfLines={1}>{e.remark}</AppText> : null}
                    </View>
                    {e.billPhoto ? <Image source={{ uri: e.billPhoto.uri }} style={s.thumb} /> : null}
                    <View>
                      <AmountText paise={e.amount} bold />
                      <Badge label={e.id.startsWith('tmp-') ? t('expense.pending') : t(`expense.status.${e.status}`)} tone={e.id.startsWith('tmp-') ? 'warning' : TONE[e.status]} />
                    </View>
                  </View>
                  {e.status === 'REJECTED' && e.rejectReason ? <AppText variant="caption" color="danger">{e.rejectReason}</AppText> : null}
                  {canEditExpense(e) ? (
                    <View style={s.actions}>
                      <Button title={t('expense.edit')} size="md" variant="secondary" onPress={() => vm.edit(e.id)} />
                      <Button title={t('expense.delete')} size="md" variant="secondary" onPress={() => vm.askDelete(e)} />
                    </View>
                  ) : null}
                </Card>
              ))}
            </View>
          ))
        ) : vm.advances.length === 0 ? <EmptyState icon="cash-plus" title={t('expense.noAdvances')} /> : vm.advances.map(a => (
          <Card key={a.id}>
            <View style={s.row}>
              <View style={s.grow}>
                <AppText variant="h3">{formatDate(a.date)}</AppText>
                <AppText variant="caption" color="textSecondary">{t('expense.givenBy', { name: a.givenByName })}</AppText>
              </View>
              <AmountText paise={a.amount} bold color="success" />
            </View>
          </Card>
        ))}
      </View>
      <ConfirmDialog visible={!!vm.toDelete} title={t('expense.deleteTitle')} message={t('expense.deleteMsg')} confirmLabel={t('expense.delete')} onConfirm={vm.confirmDelete} onCancel={vm.cancelDelete} loading={vm.deleting} destructive />
    </ScreenContainer>
  );
}
