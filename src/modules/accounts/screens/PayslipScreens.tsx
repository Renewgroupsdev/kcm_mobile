import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AmountText, AppText, Badge, Button } from '@/components/atoms';
import { Card, EmptyState, ErrorState, KeyValueRow, LoadingState } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { makeStyles } from '@/core/theme';
import { monthLabel } from '../services/format';
import { usePayslipDetailViewModel, usePayslipListViewModel } from '../viewmodels/usePayslipViewModels';

const useStyles = makeStyles(t => ({
  gap: { gap: t.spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
}));

/** accounts.payslip.list - own payslips by month (own net pay is always visible to the employee). */
export function PayslipListScreen() {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = usePayslipListViewModel();
  return (
    <ScreenContainer title={t('nav.payslips')} refreshing={vm.refreshing} onRefresh={vm.refetch}>
      <View style={s.gap}>
        {vm.loading ? <LoadingState /> : vm.error ? <ErrorState onRetry={vm.refetch} /> : vm.rows.length === 0 ? <EmptyState icon="file-document-outline" title={t('payslip.none')} /> : vm.rows.map(p => (
          <Card key={p.id} onPress={() => vm.open(p.id)}>
            <View style={s.row}>
              <AppText variant="h3">{monthLabel(p.month)}</AppText>
              <AmountText paise={p.net} bold />
            </View>
            <Badge label={t('payslip.paid')} tone="success" />
          </Card>
        ))}
      </View>
    </ScreenContainer>
  );
}

/** accounts.payslip.detail - earnings, deductions, increment, net, attendance; Download / Share PDF. */
export function PayslipDetailScreen({ route }: { route: { params: { id: string } } }) {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = usePayslipDetailViewModel(route.params.id);
  const p = vm.data;
  return (
    <ScreenContainer title={p ? monthLabel(p.month) : t('nav.payslips')} onBack={vm.goBack} footer={p ? <Button title={t('payslip.share')} leftIcon="share-variant" onPress={vm.share} fullWidth /> : undefined}>
      {vm.loading ? <LoadingState /> : vm.error || !p ? <ErrorState onRetry={vm.retry} /> : (
        <View style={s.gap}>
          <Card>
            <AppText variant="h3">{p.employee?.name}</AppText>
            <AppText variant="caption" color="textSecondary">{p.employee?.designation}</AppText>
            {p.attendanceDays !== undefined ? <KeyValueRow label={t('payslip.attendance')} value={`${p.attendanceDays} / ${p.workingDays ?? ''}`} /> : null}
          </Card>
          <Card>
            <AppText variant="h3">{t('payslip.earnings')}</AppText>
            {p.lines.filter(l => l.kind === 'EARNING').map(l => <View key={l.label} style={s.row}><AppText>{l.label}</AppText><AmountText paise={l.amount} /></View>)}
            {p.increment ? <View style={s.row}><AppText>{t('payslip.increment')}</AppText><AmountText paise={p.increment} color="success" /></View> : null}
          </Card>
          <Card>
            <AppText variant="h3">{t('payslip.deductions')}</AppText>
            {p.lines.filter(l => l.kind === 'DEDUCTION').length === 0 ? <AppText color="textSecondary">-</AppText> : p.lines.filter(l => l.kind === 'DEDUCTION').map(l => <View key={l.label} style={s.row}><AppText>{l.label}</AppText><AmountText paise={l.amount} color="danger" /></View>)}
          </Card>
          <Card>
            <View style={s.row}><AppText variant="h3">{t('payslip.net')}</AppText><AmountText paise={p.net} variant="h2" bold /></View>
          </Card>
        </View>
      )}
    </ScreenContainer>
  );
}
