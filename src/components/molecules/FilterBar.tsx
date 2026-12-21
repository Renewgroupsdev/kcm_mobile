import React from 'react';
import { ScrollView, View } from 'react-native';
import { makeStyles } from '@/core/theme';
import { Chip } from '../atoms/Chip';
import { IconButton } from '../atoms/IconButton';

export interface FilterOption { value: string; label: string }

export interface FilterBarProps {
  options: FilterOption[];
  value: string;
  onChange: (v: string) => void;
  /** Optional sort toggle button. */
  onSortPress?: () => void;
  sortLabel?: string;
}

const useStyles = makeStyles(t => ({
  row: { flexDirection: 'row', alignItems: 'center' },
  scroll: { paddingVertical: t.spacing.sm },
}));

/** Chips row + optional sort button. */
export function FilterBar({ options, value, onChange, onSortPress, sortLabel }: FilterBarProps) {
  const s = useStyles();
  return (
    <View style={s.row}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.scroll}>
        {options.map(o => (
          <Chip key={o.value} label={o.label} selected={o.value === value} onPress={() => onChange(o.value)} />
        ))}
      </ScrollView>
      {onSortPress ? <IconButton icon="sort" accessibilityLabel={sortLabel ?? 'Sort'} onPress={onSortPress} /> : null}
    </View>
  );
}
