import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { makeStyles } from '@/core/theme';
import { AppText } from '../atoms/AppText';
import { Button } from '../atoms/Button';
import { Icon, IconName } from '../atoms/Icon';

export interface EmptyStateProps {
  icon?: IconName;
  title?: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}

const useStyles = makeStyles(t => ({
  wrap: { alignItems: 'center', padding: t.spacing.xxl },
  circle: { width: 88, height: 88, borderRadius: 44, backgroundColor: t.colors.surfaceAlt, alignItems: 'center', justifyContent: 'center', marginBottom: t.spacing.lg },
  gap: { height: t.spacing.lg },
}));

/** Empty list/screen. */
export function EmptyState({ icon = 'inbox-outline', title, message, actionLabel, onAction }: EmptyStateProps) {
  const s = useStyles();
  const { t } = useTranslation();
  return (
    <View style={s.wrap}>
      <View style={s.circle}><Icon name={icon} size={40} color="textMuted" /></View>
      <AppText variant="h2" align="center">{title ?? t('state.emptyTitle')}</AppText>
      <AppText color="textSecondary" align="center">{message ?? t('state.emptyMessage')}</AppText>
      {actionLabel ? (<><View style={s.gap} /><Button title={actionLabel} onPress={onAction} variant="outline" /></>) : null}
    </View>
  );
}
