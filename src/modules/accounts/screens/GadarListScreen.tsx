import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Button, Chip } from '@/components/atoms';
import { Card, EmptyState, ErrorState, ListItem, LoadingState, SectionHeader } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { makeStyles } from '@/core/theme';
import { formatDate } from '@/core/utils/date';
import { useGadarListViewModel } from '../viewmodels/useGadarViewModels';

const useStyles = makeStyles(t => ({
  chips: { flexDirection: 'row', flexWrap: 'wrap', marginTop: t.spacing.sm },
  gap: { height: t.spacing.md },
  totals: { flexDirection: 'row', justifyContent: 'space-between', padding: t.spacing.md, backgroundColor: t.colors.surfaceAlt },
}));

/** accounts.gadar - Gadar register summary + erection records grouped by month. */
export function GadarListScreen() {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useGadarListViewModel();
  return (
    <ScreenContainer title={t('nav.gadar')} refreshing={vm.refreshing} onRefresh={vm.refetch} footer={vm.canAdd ? <Button title={t('gadar.add')} leftIcon="plus" onPress={vm.add} fullWidth /> : undefined}>
      {vm.loading ? <LoadingState /> : vm.error ? <ErrorState onRetry={vm.refetch} /> : (
        <>
          {vm.summary ? (
            <Card>
              <AppText variant="h2">{t('gadar.total', { n: vm.summary.total })}</AppText>
              <AppText variant="caption" color="textSecondary">{t('gadar.atStore', { n: vm.summary.atStore })}</AppText>
              <View style={s.chips}>{vm.summary.perSite.map(x => <Chip key={x.siteId} label={`${x.siteName.split('–')[0].trim()}: ${x.count}`} />)}</View>
            </Card>
          ) : null}
          <View style={s.gap} />
          {vm.groups.length === 0 ? <EmptyState icon="bridge" title={t('gadar.empty')} /> : vm.groups.map(g => (
            <View key={g.key}>
              <SectionHeader title={g.label} />
              <Card flush>
                {g.items.map(e => (
                  <ListItem key={e.id} chevron={e.canEdit} title={`${e.number} · ${e.vehicleName}`} subtitle={`${formatDate(e.date)} · ${e.siteName}`}
                    right={<AppText variant="caption">{t('gadar.rowTotals', { g: e.gadarCount, d: e.totalDays, t: e.totalTons })}</AppText>} onPress={e.canEdit ? () => vm.edit(e.id) : undefined} />
                ))}
                <View style={s.totals}>
                  <AppText variant="caption" bold>{t('gadar.monthTotal')}</AppText>
                  <AppText variant="caption" bold>{t('gadar.rowTotals', { g: g.gadars, d: g.days, t: g.tons })}</AppText>
                </View>
              </Card>
              <View style={s.gap} />
            </View>
          ))}
        </>
      )}
    </ScreenContainer>
  );
}
