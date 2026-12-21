import React from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AmountText, AppText, Button } from '@/components/atoms';
import { ApprovalTimeline, DecisionSheet } from '@/components/approval';
import { Card, ErrorState, KeyValueRow, LoadingState } from '@/components/molecules';
import { ApprovalStepper, ScreenContainer } from '@/components/organisms';
import { usePermission } from '@/core/permissions';
import { P } from '@/core/permissions/permissions';
import { makeStyles } from '@/core/theme';
import { formatDate } from '@/core/utils/date';
import { formatINR } from '@/core/utils/money';
import { maskAccount } from '@/domain/rules';
import { useFundDetailViewModel } from '../viewmodels/useFundDetailViewModel';

const useStyles = makeStyles(t => ({
  gap: { height: t.spacing.md },
  banner: { backgroundColor: t.colors.dangerBg, borderRadius: t.radius.md, padding: t.spacing.md, borderWidth: 1, borderColor: t.colors.danger },
  warn: { backgroundColor: t.colors.warningBg, borderRadius: t.radius.sm, padding: t.spacing.sm, marginTop: t.spacing.sm },
  line: { paddingVertical: t.spacing.md, borderBottomWidth: 1, borderBottomColor: t.colors.border },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  total: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: t.spacing.md },
  actions: { flexDirection: 'row', gap: t.spacing.md },
  half: { flex: 1 },
}));

/** accounts.fund.detail - request lines, recomputed total, payee check, approval stepper + timeline, decision. */
export function FundDetailScreen({ route }: { route: { params: { id: string } } }) {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useFundDetailViewModel(route.params.id);
  const canAmount = usePermission(P.FINANCE_AMOUNTS);
  const r = vm.r;
  const footer = !r ? undefined : vm.mayApprove ? (
    <View style={s.actions}>
      <View style={s.half}><Button title={t('approval.reject')} variant="danger" onPress={vm.openSheet} fullWidth /></View>
      <View style={s.half}><Button title={t('approval.approve')} onPress={vm.openSheet} disabled={!!vm.mismatch} fullWidth /></View>
    </View>
  ) : r.status === 'PENDING' ? <AppText align="center" color="textSecondary">{t('approval.waitingFor', { who: vm.waitingFor })}</AppText> : undefined;
  return (
    <ScreenContainer title={r?.number ?? t('nav.approvals')} subtitle={r ? formatDate(r.date) : undefined} onBack={vm.goBack} footer={footer}>
      {vm.loading ? <LoadingState /> : vm.error || !r ? <ErrorState onRetry={vm.refetch} /> : (
        <>
          {vm.mismatch ? (
            <View style={s.banner} accessibilityRole="alert">
              <AppText color="danger" bold>{t('approval.totalMismatch', { stored: formatINR(vm.mismatch.stored), calc: formatINR(vm.mismatch.calculated) })}</AppText>
              <AppText variant="caption" color="danger">{t('approval.blocked')}</AppText>
            </View>
          ) : null}
          <View style={s.gap} />
          <Card>
            <KeyValueRow label={t('approval.site')} value={r.siteName} />
            <KeyValueRow label={t('approval.department')} value={r.department} />
            <KeyValueRow label={t('approval.requiredDate')} value={formatDate(r.requiredDate)} />
            <KeyValueRow label={t('approval.priority')} value={t(`priority.${r.priority}`, { defaultValue: r.priority })} />
            <KeyValueRow label={t('approval.requestedBy')} value={r.requesterName} />
          </Card>
          <View style={s.gap} />
          <ApprovalStepper stages={r.approvals.map(a => ({ label: t(vm.workflow?.stages.find(x => x.stage === a.stage)?.labelKey ?? ''), state: a.status === 'APPROVED' ? 'approved' : a.status === 'REJECTED' ? 'rejected' : a.status === 'PENDING' ? 'current' : 'pending' }))} />
          <View style={s.gap} />
          <Card>
            <AppText variant="h3">{t('approval.lines')}</AppText>
            {r.lines.map((l, i) => (
              <View key={`${l.billNo}-${i}`} style={s.line}>
                <View style={s.row}><AppText variant="h3">{l.payeeName}</AppText><AmountText paise={l.amount} sensitive bold /></View>
                <AppText variant="caption" color="textSecondary">{l.purpose} · {t('approval.bill')} {l.billNo}</AppText>
                <Pressable accessibilityRole="button" accessibilityLabel={t('approval.showAccount')} onPress={() => vm.toggleReveal(i)}>
                  <AppText variant="caption" color="textSecondary">{vm.revealed[i] ? l.accountNo : maskAccount(l.accountNo)} · {l.ifsc}</AppText>
                </Pressable>
                {vm.payeeIssues[i] ? (
                  <View style={s.warn}>
                    <AppText variant="caption" color="warning" bold>{t('approval.payeeDiffers')}</AppText>
                    <AppText variant="caption">{t('approval.payeeNames', { payee: l.payeeName, holder: l.accountHolderName })}</AppText>
                  </View>
                ) : null}
              </View>
            ))}
            <View style={s.total}>
              <AppText variant="h3">{t('approval.total')}</AppText>
              <AmountText paise={vm.mismatch ? vm.mismatch.calculated : r.total} variant="h3" sensitive bold />
            </View>
          </Card>
          <View style={s.gap} />
          <ApprovalTimeline steps={vm.steps} />
          <DecisionSheet
            visible={vm.sheet} onClose={vm.closeSheet} title={r.number} onSubmit={vm.submit} submitting={vm.submitting} remarkRequiredOn={vm.workflow?.remarkRequiredOn ?? ['REJECT']}
            summary={<AmountText paise={r.total} variant="h2" sensitive bold />}
            labels={{ approve: t('approval.approve'), reject: t('approval.reject'), remark: t('approval.remark'), remarkRequired: t('approval.remarkRequired'), confirmTitle: t('approval.confirmApprove'), confirmMessage: canAmount ? t('approval.confirmBody', { amount: formatINR(r.total) }) : undefined, confirm: t('approval.approve'), cancel: t('action.cancel') }} />
        </>
      )}
    </ScreenContainer>
  );
}
