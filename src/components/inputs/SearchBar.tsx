import React, { useEffect, useRef, useState } from 'react';
import { TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { makeStyles, useTheme } from '@/core/theme';
import { Icon } from '../atoms/Icon';
import { IconButton } from '../atoms/IconButton';

export interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  /** Debounce (ms) before onChangeText fires. 0 = instant. Default 0 for local lists; use 300 for API search. */
  debounceMs?: number;
  autoFocus?: boolean;
}

const useStyles = makeStyles(t => ({
  box: { minHeight: t.touch.minTouch, flexDirection: 'row', alignItems: 'center', borderRadius: t.radius.pill, backgroundColor: t.colors.surfaceAlt, paddingLeft: t.spacing.md, marginBottom: t.spacing.md },
  input: { flex: 1, fontSize: t.typography.body.fontSize, color: t.colors.textPrimary, paddingHorizontal: t.spacing.sm },
}));

/** Search input. Pass debounceMs={300} for server-side search. */
export function SearchBar({ value, onChangeText, placeholder, debounceMs = 0, autoFocus }: SearchBarProps) {
  const s = useStyles();
  const c = useTheme().colors;
  const { t } = useTranslation();
  const [text, setText] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { setText(value); }, [value]);
  useEffect(() => () => { if (timer.current) { clearTimeout(timer.current); } }, []);

  const change = (v: string) => {
    setText(v);
    if (timer.current) {
      clearTimeout(timer.current);
    }
    if (debounceMs > 0) {
      timer.current = setTimeout(() => onChangeText(v), debounceMs);
    } else {
      onChangeText(v);
    }
  };

  return (
    <View style={s.box}>
      <Icon name="magnify" color="textMuted" />
      <TextInput
        value={text}
        onChangeText={change}
        placeholder={placeholder ?? t('action.search')}
        placeholderTextColor={c.textMuted}
        accessibilityLabel={placeholder ?? t('action.search')}
        autoFocus={autoFocus}
        returnKeyType="search"
        style={s.input}
      />
      {text ? <IconButton icon="close-circle" accessibilityLabel={t('action.clear')} color="textMuted" onPress={() => change('')} /> : null}
    </View>
  );
}
