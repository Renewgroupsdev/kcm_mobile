import React from 'react';
import { View } from 'react-native';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { EmptyState, ErrorState, LoadingState, SectionHeader } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { useAppNavigation } from '@/core/navigation';
import { makeStyles } from '@/core/theme';
import { istDate } from '@/core/utils/date';
import { AnalysisHeader } from '../components/AnalysisHeader';
import { BreakdownCard } from '../components/AnalysisParts';
import { summaryTiles } from '../components/summaryTiles';
import { DayCard } from '../components/ExpenseRows';
import { canEditExpense } from '../viewmodels/useExpenseViewModels';
import { SpendWho, useExpenseAnalysisViewModel } from '../viewmodels/useExpenseAnalysisViewModel';

const useStyles = makeStyles(t => ({
  gap: { gap: t.spacing.md },
  list: { gap: t.spacing.md },
}));

/** accounts.expense.analysis - spend analysis: day / week / month, myself / staff / all. */
export function ExpenseAnalysisScreen({ route }: { route?: { params?: { who?: SpendWho } } }) {
  const s = useStyles();
  const { t } = useTranslation();
  const nav = useAppNavigation();
  const vm = useExpenseAnalysisViewModel(route?.params?.who);
  const categoryName = (cat: string) => t(`master.expense.${cat.toLowerCase().replace(/_(\w)/g, (_m, ch: string) => ch.toUpperCase())}`, { defaultValue: cat });
  const fmt = (d: string, f: string) => dayjs(d).format(f);
  const range = vm.mode === 'DAY' ? fmt(vm.anchor, 'dddd, D MMM YYYY') : vm.mode === 'WEEK' ? `${fmt(vm.span.from, 'D MMM')} – ${fmt(vm.span.to, 'D MMM YYYY')}` : fmt(vm.span.from, 'MMMM YYYY');
  const title = vm.mode === 'DAY' ? (vm.anchor === istDate() ? t('expense.today') : fmt(vm.anchor, 'ddd, D MMM')) : vm.isCurrent ? t(vm.mode === 'WEEK' ? 'spend.thisWeek' : 'spend.thisMonth') : vm.mode === 'WEEK' ? `${fmt(vm.span.from, 'D MMM')} – ${fmt(vm.span.to, 'D MMM')}` : fmt(vm.span.from, 'MMMM');
  return (
    <ScreenContainer title={t('spend.title')} onBack={nav.goBack} refreshing={vm.refreshing} onRefresh={vm.refetch}>
      <View style={s.gap}>
        <AnalysisHeader title={title} range={range} mode={vm.mode} onMode={vm.setMode} prev={vm.prev} next={vm.next} isCurrent={vm.isCurrent} total={vm.total} count={vm.count} tiles={summaryTiles(vm, t)} perDay={vm.perDay} onPick={vm.pickDay} change={vm.change} anchor={vm.anchor} onToday={vm.today} onDay={vm.pickDay} canStaff={vm.canStaff} who={vm.who} onWho={vm.setWho} />
        {vm.loading ? <LoadingState /> : vm.error ? <ErrorState onRetry={vm.refetch} /> : (
          <>
            {vm.groups.length === 0 ? <EmptyState icon="chart-box-outline" title={t('spend.noData')} /> : (
              <>
                <SectionHeader title={t('spend.byCategory')} />
                <BreakdownCard rows={vm.byCategory} nameOf={categoryName} selected={vm.category} onSelect={vm.setCategory} />
                {vm.byPerson.length > 0 ? (
                  <>
                    <SectionHeader title={t('spend.byPerson')} />
                    <BreakdownCard rows={vm.byPerson} nameOf={k => k} person />
                  </>
                ) : null}
                <SectionHeader title={t(vm.category ? 'spend.entriesOf' : 'spend.allEntries', { count: vm.groups.reduce((n, g) => n + g.items.length, 0), name: vm.category ? categoryName(vm.category) : '' })} actionLabel={vm.category ? t('spend.clear') : undefined} onAction={vm.category ? () => vm.setCategory(vm.category) : undefined} />
                <View style={s.list}>
                  {vm.groups.map(g => (
                    <DayCard key={g.date} date={g.date} total={g.total} items={g.items} staffView onEdit={() => undefined} onDelete={() => undefined} canEdit={canEditExpense} categoryName={categoryName} />
                  ))}
                </View>
              </>
            )}
          </>
        )}
      </View>
    </ScreenContainer>
  );
}
