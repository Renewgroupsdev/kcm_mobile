import React from 'react';
import { Image, Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Badge } from '@/components/atoms';
import { Card, EmptyState, ErrorState, KeyValueRow, LoadingState, PhotoViewer } from '@/components/molecules';
import { ScreenContainer, SiteMap } from '@/components/organisms';
import { makeStyles } from '@/core/theme';
import { formatDateTime } from '@/core/utils/date';
import { useWorkSummaryViewModel } from '../viewmodels/useWorkSummaryViewModel';

const useStyles = makeStyles(t => ({
  photos: { flexDirection: 'row', gap: t.spacing.md },
  photo: { flex: 1 },
  img: { height: 140, borderRadius: t.radius.md, backgroundColor: t.colors.surfaceAlt },
  map: { height: 140, borderRadius: t.radius.md, marginTop: t.spacing.sm },
  gap: { height: t.spacing.md },
}));

/** accounts.worklog.summary - read-only record of a day's work. */
export function WorkSummaryScreen({ route }: { route: { params: { id: string } } }) {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useWorkSummaryViewModel(route.params.id);
  const { log } = vm;
  const loc = log?.endLocation ?? log?.startLocation;
  return (
    <ScreenContainer title={t('worklog.summary')} onBack={vm.goBack}>
      {vm.loading ? <LoadingState /> : vm.error ? <ErrorState onRetry={vm.refetch} /> : !log ? <EmptyState icon="file-question-outline" title={t('worklog.noLog')} /> : (
        <>
          <AppText variant="h2">{vm.a?.vehicle?.name} · {vm.a?.site?.name}</AppText>
          <View style={s.gap} />
          <View style={s.photos}>
            {[{ label: t('worklog.startPhoto'), p: log.startPhoto }, { label: t('worklog.endPhoto'), p: log.endPhoto }].map(x => (
              <View key={x.label} style={s.photo}>
                <AppText variant="caption" color="textSecondary">{x.label}</AppText>
                <Pressable accessibilityRole="imagebutton" accessibilityLabel={x.label} onPress={() => x.p && vm.openViewer(x.p.uri)}>
                  {x.p ? <Image source={{ uri: x.p.uri }} style={s.img} accessibilityIgnoresInvertColors /> : <View style={s.img} />}
                </Pressable>
                {x.p ? <AppText variant="caption">{formatDateTime(x.p.capturedAt)}</AppText> : null}
              </View>
            ))}
          </View>
          <View style={s.gap} />
          <Card>
            <KeyValueRow label={t('worklog.allocated')} value={t('worklog.hoursShort', { h: vm.allocated })} />
            <KeyValueRow label={t('worklog.actual')} value={log.endTime ? t('worklog.hoursShort', { h: vm.actual }) : '-'} />
            <KeyValueRow label={t('worklog.overtime')} value={log.endTime ? t('worklog.hoursShort', { h: vm.overtime }) : '-'} />
            {vm.overtime > 0 ? <Badge label={t('worklog.otShort', { h: vm.overtime })} tone="warning" /> : null}
            {vm.engineHours != null ? <KeyValueRow label={t('worklog.engineHours')} value={t('worklog.hoursShort', { h: vm.engineHours })} /> : null}
            {vm.engineHours != null ? <AppText variant="caption" color="textMuted">{t('worklog.engineNote')}</AppText> : null}
            {log.outsideSite ? <Badge label={t('worklog.outsideSiteShort')} tone="danger" /> : null}
            {log.remark ? <KeyValueRow label={t('worklog.remark')} value={log.remark} /> : null}
          </Card>
          {loc ? <SiteMap center={loc} pins={[{ id: 'p', lat: loc.lat, lng: loc.lng }]} style={s.map} zoom={0.004} /> : null}
          <PhotoViewer uri={vm.viewer} visible={!!vm.viewer} onClose={vm.closeViewer} />
        </>
      )}
    </ScreenContainer>
  );
}
