import React from 'react';
import { View } from 'react-native';
import { makeStyles } from '@/core/theme';
import { AppText } from '../atoms/AppText';
import { Button } from '../atoms/Button';

export interface SectionHeaderProps { title: string; actionLabel?: string; onAction?: () => void }

const useStyles = makeStyles(t => ({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: t.spacing.xl, paddingBottom: t.spacing.sm },
}));

/** Section title with optional action. */
export function SectionHeader({ title, actionLabel, onAction }: SectionHeaderProps) {
  const s = useStyles();
  return (
    <View style={s.row}>
      <AppText variant="h2" accessibilityRole="header">{title}</AppText>
      {actionLabel ? <Button title={actionLabel} variant="ghost" size="md" onPress={onAction} /> : null}
    </View>
  );
}
