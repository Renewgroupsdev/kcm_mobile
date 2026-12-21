import React from 'react';
import { useTranslation } from 'react-i18next';
import { IconButton } from '@/components/atoms';
import { ScreenContainer } from '@/components/organisms';
import { useThemeController } from '@/core/theme';
import { GalleryBasics } from './gallery/GalleryBasics';
import { GalleryDynamic } from './gallery/GalleryDynamic';
import { GalleryOverlays } from './gallery/GalleryOverlays';

/** Hidden dev screen that previews every shared component and both dynamic engines. */
export function ComponentGalleryScreen({ onBack }: { onBack?: () => void }) {
  const { t } = useTranslation();
  const { theme, setMode } = useThemeController();
  return (
    <ScreenContainer
      title={t('gallery.title')}
      subtitle={t('gallery.subtitle')}
      onBack={onBack}
      headerRight={
        <IconButton
          icon={theme.mode === 'dark' ? 'weather-sunny' : 'weather-night'}
          color="primaryContrast"
          accessibilityLabel={t('action.changeTheme')}
          onPress={() => setMode(theme.mode === 'dark' ? 'light' : 'dark')}
        />
      }>
      <GalleryBasics />
      <GalleryOverlays />
      <GalleryDynamic />
    </ScreenContainer>
  );
}
