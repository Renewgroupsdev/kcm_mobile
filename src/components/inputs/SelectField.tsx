import React, { useMemo, useState } from 'react';
import { FlatList, Pressable } from 'react-native';
import { useTranslation } from 'react-i18next';
import { makeStyles, useTheme } from '@/core/theme';
import { AppText } from '../atoms/AppText';
import { Icon } from '../atoms/Icon';
import { Checkbox } from '../atoms/Checkbox';
import { Button } from '../atoms/Button';
import { BottomSheet } from '../molecules/BottomSheet';
import { FieldShell } from './FieldShell';
import { SearchBar } from './SearchBar';

export interface SelectOption { value: string; label: string }

interface BaseProps {
  label?: string;
  helper?: string;
  error?: string;
  required?: boolean;
  placeholder?: string;
  options: SelectOption[];
  loading?: boolean;
  disabled?: boolean;
  /** Always show the search box (default: only for more than 6 options). */
  searchable?: boolean;
}

export interface SelectFieldProps extends BaseProps { value?: string; onChange: (v: string) => void }
export interface MultiSelectFieldProps extends BaseProps { value?: string[]; onChange: (v: string[]) => void }

const useStyles = makeStyles(t => ({
  box: { minHeight: t.touch.minTouch + 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1.5, borderRadius: t.radius.md, paddingHorizontal: t.spacing.md },
  text: { flex: 1 },
  list: { maxHeight: 360 },
  row: { minHeight: t.touch.minTouch, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  foot: { marginTop: t.spacing.md },
}));

function Trigger({ label, error, c, text, muted, onPress, disabled, s }: {
  label?: string; error?: string; c: ReturnType<typeof useTheme>['colors']; text: string; muted: boolean;
  onPress: () => void; disabled?: boolean; s: ReturnType<typeof useStyles>;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={[s.box, { borderColor: error ? c.danger : c.border, backgroundColor: disabled ? c.surfaceAlt : c.surface }]}>
      <AppText style={s.text} color={muted ? 'textMuted' : 'textPrimary'} numberOfLines={1}>{text}</AppText>
      <Icon name="chevron-down" color="textSecondary" />
    </Pressable>
  );
}

function useFiltered(options: SelectOption[]) {
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    return n ? options.filter(o => o.label.toLowerCase().includes(n)) : options;
  }, [options, q]);
  return { q, setQ, list };
}

/** Single select in a searchable bottom sheet. */
export function SelectField({ label, helper, error, required, placeholder, options, value, onChange, loading, disabled, searchable }: SelectFieldProps) {
  const s = useStyles();
  const c = useTheme().colors;
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const { q, setQ, list } = useFiltered(options);
  const selected = options.find(o => o.value === value);
  const close = () => { setOpen(false); setQ(''); };

  return (
    <FieldShell label={label} helper={helper} error={error} required={required}>
      <Trigger {...{ label, error, c, s, disabled }} text={selected?.label ?? placeholder ?? t('field.select')} muted={!selected} onPress={() => setOpen(true)} />
      <BottomSheet visible={open} onClose={close} title={label}>
        {searchable || options.length > 6 ? <SearchBar value={q} onChangeText={setQ} placeholder={t('field.searchOptions')} /> : null}
        <FlatList
          style={s.list}
          data={list}
          keyExtractor={o => o.value}
          ListEmptyComponent={<AppText color="textMuted">{loading ? t('state.loading') : t('field.noOptions')}</AppText>}
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: item.value === value }}
              onPress={() => { onChange(item.value); close(); }}
              style={s.row}>
              <AppText bold={item.value === value} color={item.value === value ? 'primary' : 'textPrimary'}>{item.label}</AppText>
              {item.value === value ? <Icon name="check" color={c.primary} /> : null}
            </Pressable>
          )}
        />
      </BottomSheet>
    </FieldShell>
  );
}

/** Multi select in a searchable bottom sheet. */
export function MultiSelectField({ label, helper, error, required, placeholder, options, value = [], onChange, loading, disabled }: MultiSelectFieldProps) {
  const s = useStyles();
  const c = useTheme().colors;
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const { q, setQ, list } = useFiltered(options);
  const text = value.length ? options.filter(o => value.includes(o.value)).map(o => o.label).join(', ') : placeholder ?? t('field.select');
  const toggle = (v: string, on: boolean) => onChange(on ? [...value, v] : value.filter(x => x !== v));
  const close = () => { setOpen(false); setQ(''); };

  return (
    <FieldShell label={label} helper={helper} error={error} required={required}>
      <Trigger {...{ label, error, c, s, disabled }} text={text} muted={!value.length} onPress={() => setOpen(true)} />
      <BottomSheet visible={open} onClose={close} title={label}>
        {options.length > 6 ? <SearchBar value={q} onChangeText={setQ} placeholder={t('field.searchOptions')} /> : null}
        <FlatList
          style={s.list}
          data={list}
          keyExtractor={o => o.value}
          ListEmptyComponent={<AppText color="textMuted">{loading ? t('state.loading') : t('field.noOptions')}</AppText>}
          renderItem={({ item }) => <Checkbox label={item.label} checked={value.includes(item.value)} onChange={on => toggle(item.value, on)} />}
        />
        <Button title={t('action.done')} onPress={close} fullWidth />
      </BottomSheet>
    </FieldShell>
  );
}
