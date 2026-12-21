import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, BrandLogo } from '@/components/atoms';
import { makeStyles, useTheme } from '@/core/theme';

const useStyles = makeStyles(t => ({
  root: { flex: 1, backgroundColor: t.colors.primary, alignItems: 'center', justifyContent: 'center', gap: t.spacing.lg },
  card: { backgroundColor: t.colors.white, borderRadius: t.radius.lg + 8, paddingHorizontal: 24, paddingVertical: 18, ...t.elevation.sheet },
  name: { letterSpacing: 1.5, textTransform: 'uppercase' },
}));

/** Shown while the app starts and the navigation config loads: company logo + full company name. */
export function SplashScreen() {
  const s = useStyles();
  const { t } = useTranslation(undefined, { useSuspense: false });
  const c = useTheme().colors;
  return (
    <View style={s.root} accessibilityLabel={t('state.loading')}>
      <View style={s.card}><BrandLogo height={120} /></View>
      <AppText variant="h1" color="primaryContrast" align="center" style={s.name}>{t('app.company', 'KCM Enterprises')}</AppText>
      <ActivityIndicator color={c.primaryContrast} />
    </View>
  );
}
