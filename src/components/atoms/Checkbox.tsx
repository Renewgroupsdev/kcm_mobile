import React from 'react';
import { Pressable, View } from 'react-native';
import { makeStyles, useTheme } from '@/core/theme';
import { AppText } from './AppText';
import { Icon } from './Icon';

export interface CheckboxProps {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  disabled?: boolean;
}

const useStyles = makeStyles(t => ({
  row: { minHeight: t.touch.minTouch, flexDirection: 'row', alignItems: 'center' },
  box: { width: 26, height: 26, borderRadius: t.radius.sm, borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginRight: t.spacing.md },
  label: { flex: 1 },
}));

/** Labelled checkbox with 48dp target. */
export function Checkbox({ checked, onChange, label, disabled }: CheckboxProps) {
  const s = useStyles();
  const c = useTheme().colors;
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled: !!disabled }}
      accessibilityLabel={label}
      disabled={disabled}
      onPress={() => onChange(!checked)}
      style={s.row}>
      <View style={[s.box, { borderColor: checked ? c.primary : c.border, backgroundColor: checked ? c.primary : c.surface }]}>
        {checked ? <Icon name="check" size={18} color={c.primaryContrast} /> : null}
      </View>
      <AppText style={s.label}>{label}</AppText>
    </Pressable>
  );
}
