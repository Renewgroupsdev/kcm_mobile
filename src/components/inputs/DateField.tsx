import React, { useState } from 'react';
import { Pressable } from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useTranslation } from 'react-i18next';
import { makeStyles, useTheme } from '@/core/theme';
import { formatDate, formatDateTime } from '@/core/utils/date';
import { AppText } from '../atoms/AppText';
import { Icon } from '../atoms/Icon';
import { FieldShell } from './FieldShell';

export interface DateFieldProps {
  label?: string;
  helper?: string;
  error?: string;
  required?: boolean;
  /** UTC ISO string. */
  value?: string;
  onChange: (iso: string | undefined) => void;
  /** date (default) or datetime. */
  mode?: 'date' | 'datetime';
  minimumDate?: Date;
  maximumDate?: Date;
  disabled?: boolean;
}

const useStyles = makeStyles(t => ({
  box: { minHeight: t.touch.minTouch + 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1.5, borderRadius: t.radius.md, paddingHorizontal: t.spacing.md },
}));

/** Native date / date-time picker. Android datetime = date dialog then time dialog. */
export function DateField({ label, helper, error, required, value, onChange, mode = 'date', minimumDate, maximumDate, disabled }: DateFieldProps) {
  const s = useStyles();
  const c = useTheme().colors;
  const { t } = useTranslation();
  const [open, setOpen] = useState<null | 'date' | 'time'>(null);
  const [draft, setDraft] = useState<Date>(new Date());
  const current = value ? new Date(value) : new Date();

  const handle = (e: DateTimePickerEvent, d?: Date) => {
    if (e.type === 'dismissed' || !d) {
      setOpen(null);
      return;
    }
    if (mode === 'datetime' && open === 'date') {
      setDraft(d);
      setOpen('time');
      return;
    }
    let result = d;
    if (mode === 'datetime' && open === 'time') {
      result = new Date(draft);
      result.setHours(d.getHours(), d.getMinutes(), 0, 0);
    }
    setOpen(null);
    onChange(result.toISOString());
  };

  const text = value ? (mode === 'datetime' ? formatDateTime(value) : formatDate(value)) : t('field.dateNone');
  return (
    <FieldShell label={label} helper={helper} error={error} required={required}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        disabled={disabled}
        onPress={() => { setDraft(current); setOpen('date'); }}
        style={[s.box, { borderColor: error ? c.danger : c.border, backgroundColor: disabled ? c.surfaceAlt : c.surface }]}>
        <AppText color={value ? 'textPrimary' : 'textMuted'}>{text}</AppText>
        <Icon name={mode === 'datetime' ? 'calendar-clock' : 'calendar'} color="textSecondary" />
      </Pressable>
      {open ? (
        <DateTimePicker
          value={open === 'time' ? draft : current}
          mode={open}
          is24Hour={false}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          onChange={handle}
        />
      ) : null}
    </FieldShell>
  );
}
