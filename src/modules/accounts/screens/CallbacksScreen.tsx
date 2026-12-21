import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AmountText, AppText, Button } from '@/components/atoms';
import { Card, EmptyState, ErrorState, LoadingState, SectionHeader } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { makeStyles } from '@/core/theme';
import { formatDateTime } from '@/core/utils/date';
import { useCallbacksViewModel } from '../viewmodels/useCallbacksViewModel';

const useStyles = makeStyles(t => ({
  row: { flexDirection: 'row', gap: t.spacing.sm, marginTop: t.spacing.sm },
  btn: { flex: 1 },
  item: { marginBottom: t.spacing.sm },
}));

/** accounts.callbacks - scheduled call-backs grouped Overdue / Today / Tomorrow / Later. */
export function CallbacksScreen() {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useCallbacksViewModel();
  return (
    <ScreenContainer title={t('followup.callbacks')} onBack={vm.goBack} refreshing={vm.refreshing} onRefresh={vm.refetch}>
      {vm.loading ? <LoadingState /> : vm.error ? <ErrorState onRetry={vm.refetch} /> : vm.groups.length === 0 ? <EmptyState icon="phone-check" title={t('followup.noCallbacks')} /> : vm.groups.map(g => (
        <View key={g.group}>
          <SectionHeader title={`${t(`followup.group.${g.group}`)} (${g.items.length})`} />
          {g.items.map(c => (
            <Card key={c.id} style={s.item} onPress={() => vm.open(c.customerId)}>
              <AppText variant="h3">{c.customerName}</AppText>
              <AppText variant="caption" color={g.group === 'OVERDUE' ? 'danger' : 'textSecondary'}>{formatDateTime(c.callbackAt as string)}</AppText>
              <AmountText paise={c.pending} sensitive />
              <AppText variant="caption" color="textSecondary" numberOfLines={1}>{c.remark}</AppText>
              <View style={s.row}>
                <View style={s.btn}><Button title={t('followup.call')} leftIcon="phone" size="md" onPress={() => vm.call(c)} fullWidth /></View>
                <View style={s.btn}><Button title={t('followup.reschedule')} variant="secondary" size="md" onPress={() => vm.markDone(c.customerId)} fullWidth /></View>
                <View style={s.btn}><Button title={t('followup.markDone')} variant="secondary" size="md" onPress={() => vm.markDone(c.customerId)} fullWidth /></View>
              </View>
            </Card>
          ))}
        </View>
      ))}
    </ScreenContainer>
  );
}
