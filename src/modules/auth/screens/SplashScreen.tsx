import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator } from 'react-native';
import { AppText, Icon } from '@/components/atoms';
import { makeStyles, useTheme } from '@/core/theme';

const useStyles = makeStyles(t => ({
  root: { flex: 1, backgroundColor: t.colors.primary, alignItems: 'center', justifyContent: 'center', gap: t.spacing.lg },
}));

/** Shown while the session is restored and navigation config loads. */
export function SplashScreen() {
  const s = useStyles();
  const { t } = useTranslation();
  const c = useTheme().colors;
  return (
    <View style={s.root} accessibilityLabel={t('state.loading')}>
      <Icon name="crane" size={72} color="primaryContrast" />
      <AppText variant="h1" color="primaryContrast">{t('app.name')}</AppText>
      <ActivityIndicator color={c.primaryContrast} />
    </View>
  );
}
