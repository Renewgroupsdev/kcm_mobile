import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { makeStyles } from '@/core/theme';
import { AppText } from '../atoms/AppText';
import { Button } from '../atoms/Button';
import { Icon } from '../atoms/Icon';

export interface ErrorStateProps { title?: string; message?: string; onRetry?: () => void }

const useStyles = makeStyles(t => ({
  wrap: { alignItems: 'center', padding: t.spacing.xxl },
  circle: { width: 88, height: 88, borderRadius: 44, backgroundColor: t.colors.dangerBg, alignItems: 'center', justifyContent: 'center', marginBottom: t.spacing.lg },
  gap: { height: t.spacing.lg },
}));

/** Error with retry. */
export function ErrorState({ title, message, onRetry }: ErrorStateProps) {
  const s = useStyles();
  const { t } = useTranslation();
  return (
    <View style={s.wrap} accessibilityRole="alert">
      <View style={s.circle}><Icon name="alert-circle-outline" size={40} color="danger" /></View>
      <AppText variant="h2" align="center">{title ?? t('state.errorTitle')}</AppText>
      <AppText color="textSecondary" align="center">{message ?? t('state.errorMessage')}</AppText>
      {onRetry ? (<><View style={s.gap} /><Button title={t('action.retry')} leftIcon="refresh" onPress={onRetry} /></>) : null}
    </View>
  );
}
