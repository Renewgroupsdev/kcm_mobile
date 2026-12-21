import React from 'react';
import { useTranslation } from 'react-i18next';
import { AppText, Button, Spacer } from '@/components/atoms';
import { Card, KeyValueRow } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { ENV } from '@/config/env';

/** Temporary home screen. Replaced by the real navigator in Phase 4. */
export function HomePlaceholder({ onOpenGallery }: { onOpenGallery: () => void }) {
  const { t } = useTranslation();
  return (
    <ScreenContainer title={t('app.name')} subtitle="Phase 2 OK">
      <Button title={t('action.openGallery')} leftIcon="palette" size="xl" fullWidth onPress={onOpenGallery} />
      <Spacer />
      <Card>
        <AppText variant="h3">ENV</AppText>
        {Object.entries(ENV).map(([k, v]) => <KeyValueRow key={k} label={k} value={JSON.stringify(v)} />)}
      </Card>
    </ScreenContainer>
  );
}
