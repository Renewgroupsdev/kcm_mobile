import React from 'react';
import { Pressable } from 'react-native';
import { makeStyles, useTheme } from '@/core/theme';
import { AppText } from './AppText';
import { Icon, IconName } from './Icon';

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: IconName;
}

const useStyles = makeStyles(t => ({
  box: { minHeight: 36, paddingHorizontal: t.spacing.md, borderRadius: t.radius.pill, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginRight: t.spacing.sm },
  icon: { marginRight: 4 },
}));

/** Selectable chip. */
export function Chip({ label, selected, onPress, icon }: ChipProps) {
  const s = useStyles();
  const c = useTheme().colors;
  const fg = selected ? c.primaryContrast : c.textPrimary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      accessibilityLabel={label}
      onPress={onPress}
      style={[s.box, { backgroundColor: selected ? c.primary : c.surface, borderColor: selected ? c.primary : c.border }]}>
      {icon ? <Icon name={icon} size={16} color={fg} /> : null}
      <AppText variant="bodySmall" bold style={[{ color: fg }, icon ? s.icon : null]}>{label}</AppText>
    </Pressable>
  );
}
