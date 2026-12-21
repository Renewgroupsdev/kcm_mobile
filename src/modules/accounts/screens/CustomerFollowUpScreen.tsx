import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AmountText, AppText, Badge, Button, IconButton } from '@/components/atoms';
import { Card, EmptyState, ErrorState, LoadingState, TabBarTop } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { makeStyles } from '@/core/theme';
import { formatDate, formatDateTime } from '@/core/utils/date';
import { BalanceBreakdown, MoneyRow } from '../components';
import { useCustomerFollowUpViewModel } from '../viewmodels/useCustomerFollowUpViewModel';

const useStyles = makeStyles(t => ({
  gap: { height: t.spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  item: { marginBottom: t.spacing.sm },
  tags: { flexDirection: 'row', gap: t.spacing.sm, marginTop: t.spacing.xs },
}));

/** accounts.calllist.customer - balance split, bills, call history and sites of one customer. */
export function CustomerFollowUpScreen({ route }: { route: { params: { id: string } } }) {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useCustomerFollowUpViewModel(route.params.id);
  const d = vm.data;
  return (
    <ScreenContainer
      title={d?.customer.name ?? t('nav.customers')} subtitle={d?.customer.phone} onBack={vm.goBack} refreshing={vm.refreshing} onRefresh={vm.refetch}
      headerRight={d ? <View style={s.row}><IconButton icon="phone" accessibilityLabel={t('followup.call')} onPress={vm.call} color="white" /><IconButton icon="whatsapp" accessibilityLabel="WhatsApp" onPress={vm.whatsapp} color="white" /></View> : undefined}
      footer={d ? <Button title={t('followup.logCall')} leftIcon="phone-log" onPress={vm.logCall} fullWidth /> : undefined}>
      {vm.loading ? <LoadingState /> : vm.error || !d ? <ErrorState onRetry={vm.refetch} /> : (
        <>
          <Card>
            <BalanceBreakdown {...d.balance} />
            {d.saidPaid ? <View style={s.tags}><Badge label={t('followup.saidPaid')} tone="info" /></View> : null}
          </Card>
          <View style={s.gap} />
          <TabBarTop activeKey={vm.tab} onChange={k => vm.setTab(k as typeof vm.tab)} tabs={[
            { key: 'bills', label: t('followup.bills') }, { key: 'calls', label: t('followup.calls') }, { key: 'sites', label: t('followup.sites') },
          ]} />
          <View style={s.gap} />
          {vm.tab === 'bills' ? (d.bills.length === 0 ? <EmptyState icon="receipt-text-check" title={t('followup.noBills')} /> : d.bills.map(b => (
            <Card key={b.id} style={s.item}>
              <View style={s.row}>
                <AppText variant="h3">{b.number}</AppText>
                <Badge label={t('followup.daysOverdue', { n: b.overdueDays })} tone={b.overdueDays > 30 ? 'danger' : b.overdueDays > 0 ? 'warning' : 'neutral'} />
              </View>
              <AppText variant="caption" color="textSecondary">{b.siteName} · {t('followup.due')} {formatDate(b.dueDate)}</AppText>
              <MoneyRow label={t('followup.dueNow')} paise={b.balance.dueNow} bold />
              {b.tds > 0 ? <MoneyRow label={t('followup.tds')} paise={b.balance.tds} muted /> : null}
              {b.retention > 0 ? <MoneyRow label={t('followup.retention')} paise={b.balance.retention} muted /> : null}
              {b.partPaid ? <Badge label={t('followup.partPaid')} tone="info" /> : null}
            </Card>
          ))) : null}
          {vm.tab === 'calls' ? (d.calls.length === 0 ? <EmptyState icon="phone-off" title={t('followup.noCalls')} /> : d.calls.map(c => (
            <Card key={c.id} style={s.item}>
              <View style={s.row}>
                <AppText variant="h3">{t(`followup.result.${c.result}`)}</AppText>
                {c.missed ? <Badge label={t('followup.missed')} tone="danger" /> : null}
              </View>
              <AppText variant="caption" color="textSecondary">{formatDateTime(c.calledAt)} · {c.byName}</AppText>
              <AppText variant="body">{c.remark}</AppText>
              {c.promisedDate ? <AppText variant="caption" color="textSecondary">{t('followup.promisedOn', { date: formatDate(c.promisedDate) })}{c.promisedAmount ? <> · <AmountText paise={c.promisedAmount} variant="caption" sensitive /></> : null}</AppText> : null}
              {c.callbackAt ? <AppText variant="caption" color="textSecondary">{t('followup.callbackAt', { at: formatDateTime(c.callbackAt) })}</AppText> : null}
            </Card>
          ))) : null}
          {vm.tab === 'sites' ? d.sites.map(x => (
            <Card key={x.siteId} style={s.item}>
              <AppText variant="h3">{x.siteName}</AppText>
              <MoneyRow label={t('followup.billed')} paise={x.billed} />
              <MoneyRow label={t('followup.received')} paise={x.received} />
              <MoneyRow label={t('followup.totalPending')} paise={x.pending} bold />
            </Card>
          )) : null}
        </>
      )}
    </ScreenContainer>
  );
}
