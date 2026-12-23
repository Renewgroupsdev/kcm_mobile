import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Icon } from '@/components/atoms';
import { ConfirmDialog, EmptyState, ErrorState, LoadingState } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { makeStyles } from '@/core/theme';
import { DayStats, DayTile, JobCard } from '../components/AssignJobParts';
import { useAssignmentsViewModel } from '../viewmodels/useAssignmentsViewModel';

const useStyles = makeStyles(t => ({
  root: { flex: 1 },
  gap: { gap: t.spacing.md },
  days: { paddingRight: t.spacing.lg },
  fab: { position: 'absolute', right: t.spacing.lg, bottom: t.spacing.xl, width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center', backgroundColor: t.colors.accent, ...t.elevation.fab },
  space: { height: 80 },
}));

/** frontoffice.assignments - pick a day, see how many jobs are planned / started / done, and each job as a card. */
export function WorkAssignmentsScreen() {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useAssignmentsViewModel();
  return (
    <View style={s.root}>
      <ScreenContainer title={t('assign.list')} subtitle={t('assign.count', { count: vm.jobs.length })} refreshing={vm.refreshing} onRefresh={vm.refetch}>
        <View style={s.gap}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.days}>
            {vm.days.map(d => <DayTile key={d.date} weekday={d.weekday} num={d.num} isToday={d.isToday} selected={vm.date === d.date} onPress={() => vm.setDate(d.date)} />)}
          </ScrollView>
          {vm.loading ? <LoadingState /> : vm.error ? <ErrorState onRetry={vm.refetch} /> : vm.jobs.length === 0 ? <EmptyState icon="clipboard-text-clock-outline" title={t('assign.listEmpty')} /> : (
            <>
              <DayStats counts={vm.counts} />
              {vm.jobs.map(j => <JobCard key={j.id} job={j} onCancel={vm.askCancel} onEdit={vm.edit} />)}
            </>
          )}
          <View style={s.space} />
        </View>
        <ConfirmDialog visible={!!vm.toCancel} title={t('assign.cancel')} message={t('assign.cancelMsg')} confirmLabel={t('assign.cancel')} cancelLabel={t('assign.keep')} onConfirm={vm.confirmCancel} onCancel={vm.dismissCancel} loading={vm.cancelling} destructive />
      </ScreenContainer>
      <Pressable style={s.fab} accessibilityRole="button" accessibilityLabel={t('assign.title')} onPress={vm.add}><Icon name="plus" size={30} color="white" /></Pressable>
    </View>
  );
}
