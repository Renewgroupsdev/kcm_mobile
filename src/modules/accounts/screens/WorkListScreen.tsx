import React from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/atoms';
import { Card, EmptyState, ErrorState, ListItem, LoadingState } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { formatTime } from '@/core/utils/date';
import { DateStrip } from '../components/DateStrip';
import { TodayWorkCard } from '../components/TodayWorkCard';
import { useWorkListViewModel } from '../viewmodels/useWorkListViewModel';

/** accounts.worklog.list - "My Work": today's cards with START / END, past days as compact rows. */
export function WorkListScreen() {
  const { t } = useTranslation();
  const vm = useWorkListViewModel();
  return (
    <ScreenContainer title={t('nav.myWork')} refreshing={vm.refreshing} onRefresh={vm.refresh}>
      <DateStrip dates={vm.dates} selected={vm.selectedDate} onSelect={vm.selectDate} />
      {vm.loading ? <LoadingState /> : vm.error ? <ErrorState onRetry={vm.refresh} /> : vm.assignments.length === 0 ? (
        <EmptyState icon="calendar-blank" title={vm.isToday ? t('worklog.emptyToday') : t('worklog.emptyDay')} message={vm.isToday ? t('worklog.emptyHint') : undefined} />
      ) : vm.isToday ? (
        vm.assignments.map(a => (
          <TodayWorkCard
            key={a.id} a={a} now={vm.now}
            onStart={() => vm.startWork(a)} onEnd={() => vm.endWork(a)} onSummary={() => vm.openSummary(a)}
            onDirections={() => vm.openSiteDirections(a)} onCall={() => vm.callInCharge(a)}
          />
        ))
      ) : (
        <Card flush>
          {vm.assignments.map(a => (
            <ListItem
              key={a.id} chevron onPress={() => vm.openSummary(a)}
              title={`${a.vehicle?.name} · ${a.site?.name}`}
              subtitle={a.log?.endTime ? `${formatTime(a.log.startTime)} – ${formatTime(a.log.endTime)} · ${t('worklog.hoursShort', { h: a.log.actualHours })}` : t(`worklog.status.${a.status}`)}
              right={(a.log?.overtimeHours ?? 0) > 0 ? <Badge label={t('worklog.otShort', { h: a.log?.overtimeHours })} tone="warning" /> : undefined}
            />
          ))}
        </Card>
      )}
    </ScreenContainer>
  );
}
