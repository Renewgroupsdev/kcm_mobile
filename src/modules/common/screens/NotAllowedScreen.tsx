import React from 'react';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { navigationRef, SCREEN } from '@/core/navigation';

/** Shown for forbidden or unknown routes (deep links, notification taps, navigateTo). */
export function NotAllowedScreen() {
  const { t } = useTranslation();
  const goHome = () => navigationRef.isReady() && navigationRef.navigate('Main', { screen: SCREEN.home });
  return (
    <ScreenContainer title={t('common.notAllowedTitle')}>
      <EmptyState icon="lock-outline" title={t('common.notAllowedTitle')} message={t('common.notAllowedHint')} actionLabel={t('common.goHome')} onAction={goHome} />
    </ScreenContainer>
  );
}
