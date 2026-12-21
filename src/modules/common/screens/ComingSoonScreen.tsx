import React from 'react';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { useAppNavigation } from '@/core/navigation';

/** Placeholder for screens built in later module prompts. Replace by registering the real screen under the same id. */
export function makeComingSoon(titleKey: string) {
  function ComingSoon() {
    const { t } = useTranslation();
    const nav = useAppNavigation();
    return (
      <ScreenContainer title={t(titleKey)} onBack={nav.canGoBack() ? nav.goBack : undefined}>
        <EmptyState icon="hammer-wrench" title={t('common.comingSoon')} message={t('common.comingSoonHint')} />
      </ScreenContainer>
    );
  }
  return ComingSoon;
}
