import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Badge, Button } from '@/components/atoms';
import { Card, EmptyState, ErrorState, LoadingState, SectionHeader } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { makeStyles } from '@/core/theme';
import { formatDate } from '@/core/utils/date';
import { useDriverDocsViewModel } from '../viewmodels/usePayslipViewModels';

const useStyles = makeStyles(t => ({
  gap: { gap: t.spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  expired: { backgroundColor: t.colors.dangerBg, padding: t.spacing.sm, borderRadius: t.radius.sm },
}));

/** accounts.driverdocs - my vehicles' documents; third-party certificate first; share to WhatsApp. */
export function DriverDocsScreen() {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useDriverDocsViewModel();
  return (
    <ScreenContainer title={t('nav.driverDocs')} refreshing={vm.refreshing} onRefresh={vm.refetch}>
      <View style={s.gap}>
        {vm.loading ? <LoadingState /> : vm.error ? <ErrorState onRetry={vm.refetch} /> : vm.vehicles.length === 0 ? <EmptyState icon="card-account-details-outline" title={t('driverdocs.none')} /> : vm.vehicles.map(v => (
          <View key={v.id} style={s.gap}>
            <SectionHeader title={`${v.name}${v.regNo ? ` · ${v.regNo}` : ''}`} />
            {v.docs.map(d => (
              <Card key={d.id}>
                <View style={s.row}>
                  <AppText variant="h3">{t(`vehicle.doc.${d.type}`)}</AppText>
                  <Badge label={d.daysLeft < 0 ? t('vehicle.expired') : `${d.daysLeft} ${t('vehicle.days')}`} tone={d.daysLeft < 0 ? 'danger' : d.daysLeft < 30 ? 'warning' : 'success'} />
                </View>
                <AppText variant="caption" color="textSecondary">{formatDate(d.issueDate)} – {formatDate(d.expiryDate)}</AppText>
                {d.daysLeft < 0 ? <View style={s.expired}><AppText color="danger" bold>{t('driverdocs.expiredBanner')}</AppText></View> : null}
                {d.type === 'THIRD_PARTY' ? <Button title={t('driverdocs.whatsapp')} leftIcon="whatsapp" onPress={() => vm.share(d)} fullWidth /> : <Button title={t('driverdocs.share')} variant="secondary" size="md" onPress={() => vm.share(d)} fullWidth />}
              </Card>
            ))}
          </View>
        ))}
      </View>
    </ScreenContainer>
  );
}
