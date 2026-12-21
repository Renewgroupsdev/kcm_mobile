import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/atoms';
import { Card, EmptyState, ErrorState, KeyValueRow, LoadingState } from '@/components/molecules';
import { ScreenContainer, SiteMap } from '@/components/organisms';
import { makeStyles } from '@/core/theme';
import { useSiteDirectionsViewModel } from '../viewmodels/useSiteDirectionsViewModel';

const useStyles = makeStyles(t => ({ map: { height: 280, borderRadius: t.radius.lg, marginBottom: t.spacing.md } }));

/** tracking.site.directions - map with the site boundary, centre pin and my position. */
export function SiteDirectionsScreen({ route }: { route?: { params?: { siteId?: string } } }) {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useSiteDirectionsViewModel(route?.params?.siteId);
  return (
    <ScreenContainer title={t('directions.title')} onBack={vm.goBack}>
      {vm.loading ? <LoadingState /> : vm.error ? <ErrorState onRetry={vm.retry} /> : !vm.site ? <EmptyState icon="map-marker-off" title={t('directions.noSite')} /> : (
        <>
          <SiteMap style={s.map} center={vm.site.center} boundary={vm.site.boundary} showsUserLocation pins={vm.me ? [{ id: 'me', lat: vm.me.lat, lng: vm.me.lng, title: t('directions.me') }] : []} />
          <Card>
            <KeyValueRow label={t('directions.site')} value={vm.site.name} />
            <KeyValueRow label={t('directions.address')} value={vm.site.address} />
            {vm.site.customerName ? <KeyValueRow label={t('directions.customer')} value={vm.site.customerName} /> : null}
            <KeyValueRow label={t('directions.distance')} value={vm.distanceKm != null ? `${vm.distanceKm} km` : t('directions.locating')} />
          </Card>
          <Button title={t('directions.open')} size="xl" fullWidth leftIcon="directions" onPress={vm.open} />
        </>
      )}
    </ScreenContainer>
  );
}
