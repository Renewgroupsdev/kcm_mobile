import React from 'react';
import { Pressable, View } from 'react-native';
import { makeStyles, useTheme } from '@/core/theme';
import { AppText } from './AppText';

export interface RadioOption { value: string; label: string }

export interface RadioGroupProps {
  options: RadioOption[];
  value?: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}

const useStyles = makeStyles(t => ({
  row: { minHeight: t.touch.minTouch, flexDirection: 'row', alignItems: 'center' },
  outer: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginRight: t.spacing.md },
  inner: { width: 12, height: 12, borderRadius: 6 },
}));

/** Vertical radio list. */
export function RadioGroup({ options, value, onChange, disabled }: RadioGroupProps) {
  const s = useStyles();
  const c = useTheme().colors;
  return (
    <View accessibilityRole="radiogroup">
      {options.map(o => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ selected: on, disabled: !!disabled }}
            accessibilityLabel={o.label}
            disabled={disabled}
            onPress={() => onChange(o.value)}
            style={s.row}>
            <View style={[s.outer, { borderColor: on ? c.primary : c.border }]}>
              {on ? <View style={[s.inner, { backgroundColor: c.primary }]} /> : null}
            </View>
            <AppText>{o.label}</AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
