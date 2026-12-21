import React, { ReactNode } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { makeStyles } from '@/core/theme';
import { AppText } from '../atoms/AppText';
import { IconButton } from '../atoms/IconButton';

export interface AppHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  /** Right-side actions, e.g. <IconButton/>. */
  right?: ReactNode;
}

const useStyles = makeStyles(t => ({
  bar: { flexDirection: 'row', alignItems: 'center', backgroundColor: t.colors.primary, paddingHorizontal: t.spacing.sm, minHeight: 64 },
  pad: { width: t.spacing.md },
  mid: { flex: 1 },
}));

/** Navy app bar with back, title, subtitle and actions. */
export function AppHeader({ title, subtitle, onBack, right }: AppHeaderProps) {
  const s = useStyles();
  const { t } = useTranslation();
  return (
    <View style={s.bar}>
      {onBack ? <IconButton icon="arrow-left" color="primaryContrast" accessibilityLabel={t('action.back')} onPress={onBack} /> : <View style={s.pad} />}
      <View style={s.mid}>
        <AppText variant="h2" color="primaryContrast" numberOfLines={1} accessibilityRole="header">{title}</AppText>
        {subtitle ? <AppText variant="caption" color="primaryContrast" numberOfLines={1}>{subtitle}</AppText> : null}
      </View>
      {right}
    </View>
  );
}
