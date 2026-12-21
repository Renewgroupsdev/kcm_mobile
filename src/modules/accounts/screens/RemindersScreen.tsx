import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AmountText, AppText, Badge, IconButton } from '@/components/atoms';
import { BottomSheet, Card, EmptyState, ErrorState, KeyValueRow, LoadingState, TabBarTop } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { makeStyles } from '@/core/theme';
import { formatDate } from '@/core/utils/date';
import { DueReminder } from '@/domain/models/views';
import { MoneyRow, MonthCalendar } from '../components';
import { useRemindersViewModel } from '../viewmodels/useRemindersViewModel';

const useStyles = makeStyles(t => ({
  gap: { height: t.spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  item: { marginBottom: t.spacing.sm },
}));

function ReminderCard({ r, onPress }: { r: DueReminder; onPress: () => void }) {
  const s = useStyles();
  const { t } = useTranslation();
  const late = r.daysLeft < 0;
  return (
    <Card style={s.item} onPress={onPress}>
      <View style={s.row}>
        <AppText variant="h3">{r.vehicleName ?? ''} · {t(`followup.kind.${r.kind === 'DOC' ? r.title : r.kind}`, { defaultValue: r.title })}</AppText>
        <Badge label={late ? t('followup.overdueBy', { n: -r.daysLeft }) : t('followup.inDays', { n: r.daysLeft })} tone={late ? 'danger' : r.daysLeft <= 7 ? 'warning' : 'info'} />
      </View>
      {r.kind === 'TAX' && r.window
        ? <AppText variant="body" color="warning">{t('followup.taxWindow', { from: formatDate(r.window.from), to: formatDate(r.window.to) })}</AppText>
        : <AppText variant="caption" color="textSecondary">{t('followup.due')} {formatDate(r.dueDate)}</AppText>}
      {r.amount ? <AmountText paise={r.amount} sensitive /> : null}
    </Card>
  );
}

/** accounts.reminders - EMI | Vehicle documents | E-way, plus a month calendar. Read-only. */
export function RemindersScreen() {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useRemindersViewModel();
  const list = vm.calendar ? vm.dayItems : vm.items;
  return (
    <ScreenContainer
      title={t('nav.reminders')} refreshing={vm.refreshing} onRefresh={vm.refetch}
      headerRight={<IconButton icon={vm.calendar ? 'format-list-bulleted' : 'calendar-month'} accessibilityLabel={t(vm.calendar ? 'followup.listView' : 'followup.calendarView')} onPress={vm.toggleCalendar} color="white" />}>
      {vm.calendar ? (
        <>
          <MonthCalendar month={vm.month} dots={vm.dots} selected={vm.selected} onSelect={vm.setSelected} onPrev={vm.prevMonth} onNext={vm.nextMonth} />
          <View style={s.gap} />
        </>
      ) : (
        <>
          <TabBarTop activeKey={vm.segment} onChange={k => vm.setSegment(k as typeof vm.segment)} tabs={[
            { key: 'EMI', label: t('followup.seg.EMI') }, { key: 'DOC', label: t('followup.seg.DOC') }, { key: 'EWAY', label: t('followup.seg.EWAY') },
          ]} />
          <View style={s.gap} />
        </>
      )}
      {vm.loading ? <LoadingState /> : vm.error ? <ErrorState onRetry={vm.refetch} /> : list.length === 0
        ? <EmptyState icon="calendar-check" title={t(vm.calendar && !vm.selected ? 'followup.pickDay' : 'followup.noReminders')} />
        : list.map(r => <ReminderCard key={`${r.kind}-${r.id}`} r={r} onPress={() => vm.openDetail(r)} />)}
      <BottomSheet visible={!!vm.detail} onClose={vm.closeDetail} title={vm.detail ? `${vm.detail.vehicleName ?? ''} ${vm.detail.title}` : undefined}>
        {vm.detail ? (
          <View>
            <KeyValueRow label={t('followup.due')} value={formatDate(vm.detail.dueDate)} />
            {vm.detail.amount ? <MoneyRow label={t('followup.amount')} paise={vm.detail.amount} /> : null}
            {vm.detail.window ? <KeyValueRow label={t('followup.payBetween')} value={t('followup.taxWindow', { from: formatDate(vm.detail.window.from), to: formatDate(vm.detail.window.to) })} /> : null}
            {vm.detail.status ? <KeyValueRow label={t('followup.status')} value={vm.detail.status} /> : null}
          </View>
        ) : null}
      </BottomSheet>
    </ScreenContainer>
  );
}
