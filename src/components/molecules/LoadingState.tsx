import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { makeStyles, useTheme } from '@/core/theme';
import { AppText } from '../atoms/AppText';

const useStyles = makeStyles(t => ({ wrap: { alignItems: 'center', padding: t.spacing.xxl } }));

/** Centered spinner. */
export function LoadingState({ message }: { message?: string }) {
  const s = useStyles();
  const { t } = useTranslation();
  const c = useTheme().colors;
  return (
    <View style={s.wrap}>
      <ActivityIndicator size="large" color={c.primary} />
      <AppText color="textSecondary">{message ?? t('state.loading')}</AppText>
    </View>
  );
}
