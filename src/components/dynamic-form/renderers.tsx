import React, { ComponentType, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { makeStyles } from '@/core/theme';
import { getCurrentPosition } from '@/core/services/location';
import { toast } from '@/core/ui/toastStore';
import { GeoPoint, PhotoValue } from '@/domain/models/common';
import { AppText } from '../atoms/AppText';
import { AmountText } from '../atoms/AmountText';
import { Button } from '../atoms/Button';
import { Checkbox } from '../atoms/Checkbox';
import { RadioGroup } from '../atoms/RadioGroup';
import { Switch } from '../atoms/Switch';
import { AmountField } from '../inputs/AmountField';
import { BarcodeField } from '../inputs/BarcodeField';
import { DateField } from '../inputs/DateField';
import { FieldShell } from '../inputs/FieldShell';
import { NumberField } from '../inputs/NumberField';
import { PhotoField } from '../inputs/PhotoField';
import { MultiSelectField, SelectField } from '../inputs/SelectField';
import { TextField } from '../inputs/TextField';
import { FieldSchema, FieldType, ResolvedOption } from './types';

export interface FieldRendererProps {
  field: FieldSchema;
  label: string;
  helper?: string;
  placeholder?: string;
  /** Already translated. */
  error?: string;
  required: boolean;
  value: unknown;
  onChange: (v: unknown) => void;
  disabled: boolean;
  options: ResolvedOption[];
  optionsLoading: boolean;
}

const str = (v: unknown) => (typeof v === 'string' ? v : undefined);
const num = (v: unknown) => (typeof v === 'number' ? v : undefined);

const Text: ComponentType<FieldRendererProps> = p => (
  <TextField label={p.label} helper={p.helper} placeholder={p.placeholder} error={p.error} required={p.required}
    value={str(p.value) ?? ''} onChangeText={p.onChange} readOnly={p.disabled} maxLength={p.field.maxLength}
    multiline={p.field.type === 'textarea'} textAlignVertical={p.field.type === 'textarea' ? 'top' : 'center'} />
);

const Number_: ComponentType<FieldRendererProps> = p => (
  <NumberField label={p.label} helper={p.helper} placeholder={p.placeholder} error={p.error} required={p.required}
    value={num(p.value)} onChange={p.onChange} decimals={2} readOnly={p.disabled} />
);

const Amount: ComponentType<FieldRendererProps> = p => (
  <AmountField label={p.label} helper={p.helper} placeholder={p.placeholder} error={p.error} required={p.required}
    value={num(p.value)} onChange={p.onChange} readOnly={p.disabled} />
);

const Date_: ComponentType<FieldRendererProps> = p => (
  <DateField label={p.label} helper={p.helper} error={p.error} required={p.required} value={str(p.value)}
    onChange={p.onChange} mode={p.field.type === 'datetime' ? 'datetime' : 'date'} disabled={p.disabled} />
);

const Select_: ComponentType<FieldRendererProps> = p => (
  <SelectField label={p.label} helper={p.helper} placeholder={p.placeholder} error={p.error} required={p.required}
    options={p.options} loading={p.optionsLoading} value={str(p.value)} onChange={p.onChange} disabled={p.disabled} />
);

const Multi: ComponentType<FieldRendererProps> = p => (
  <MultiSelectField label={p.label} helper={p.helper} placeholder={p.placeholder} error={p.error} required={p.required}
    options={p.options} loading={p.optionsLoading} value={Array.isArray(p.value) ? (p.value as string[]) : []}
    onChange={p.onChange} disabled={p.disabled} />
);

const Radio: ComponentType<FieldRendererProps> = p => (
  <FieldShell label={p.label} helper={p.helper} error={p.error} required={p.required}>
    <RadioGroup options={p.options} value={str(p.value)} onChange={p.onChange} disabled={p.disabled} />
  </FieldShell>
);

const Check: ComponentType<FieldRendererProps> = p => (
  <FieldShell helper={p.helper} error={p.error}>
    <Checkbox label={p.label} checked={p.value === true} onChange={p.onChange} disabled={p.disabled} />
  </FieldShell>
);

const useRowStyles = makeStyles(t => ({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: t.touch.minTouch },
  label: { flex: 1, paddingRight: t.spacing.md },
  gap: { height: t.spacing.sm },
}));

const Switch_: ComponentType<FieldRendererProps> = p => {
  const s = useRowStyles();
  return (
    <FieldShell helper={p.helper} error={p.error}>
      <View style={s.row}>
        <AppText style={s.label}>{p.label}</AppText>
        <Switch value={p.value === true} onValueChange={p.onChange} disabled={p.disabled} accessibilityLabel={p.label} />
      </View>
    </FieldShell>
  );
};

const Photo: ComponentType<FieldRendererProps> = p => (
  <PhotoField label={p.label} helper={p.helper} error={p.error} required={p.required}
    value={p.value as PhotoValue | undefined} onChange={p.onChange} disabled={p.disabled} />
);

const Photos: ComponentType<FieldRendererProps> = p => {
  const { t } = useTranslation();
  const s = useRowStyles();
  const list = Array.isArray(p.value) ? (p.value as PhotoValue[]) : [];
  return (
    <FieldShell label={p.label} helper={p.helper} error={p.error} required={p.required}>
      {list.map((ph, i) => (
        <View key={`${ph.uri}-${i}`}>
          <PhotoField value={ph} onChange={v => p.onChange(v ? list.map((x, j) => (j === i ? v : x)) : list.filter((_, j) => j !== i))} disabled={p.disabled} />
        </View>
      ))}
      {!p.disabled && (!p.field.max || list.length < p.field.max) ? (
        <PhotoField key={list.length} onChange={v => v && p.onChange([...list, v])} />
      ) : null}
      <View style={s.gap} />
      <AppText variant="caption" color="textMuted">{t('field.photoRequired')}: {list.length}</AppText>
    </FieldShell>
  );
};

const Barcode: ComponentType<FieldRendererProps> = p => (
  <BarcodeField label={p.label} helper={p.helper} error={p.error} required={p.required} value={str(p.value)} onChange={p.onChange} disabled={p.disabled} />
);

const Location_: ComponentType<FieldRendererProps> = p => {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const v = p.value as GeoPoint | undefined;
  const capture = async () => {
    setBusy(true);
    const pos = await getCurrentPosition();
    setBusy(false);
    if (pos) {
      p.onChange(pos);
    } else {
      toast.error(t('field.location'));
    }
  };
  return (
    <FieldShell label={p.label} helper={p.helper} error={p.error} required={p.required}>
      {v ? <AppText tabular>{v.lat.toFixed(5)}, {v.lng.toFixed(5)}</AppText> : null}
      <Button title={t('action.captureLocation')} leftIcon="crosshairs-gps" variant="secondary" loading={busy} disabled={p.disabled} onPress={capture} />
    </FieldShell>
  );
};

const Section: ComponentType<FieldRendererProps> = p => (
  <AppText variant="h3" color="primary" accessibilityRole="header">{p.label}</AppText>
);

const Computed: ComponentType<FieldRendererProps> = p => {
  const s = useRowStyles();
  const n = num(p.value);
  return (
    <FieldShell label={p.label} helper={p.helper}>
      <View style={s.row}>
        {n == null ? <AppText color="textMuted">—</AppText>
          : p.field.computed?.format === 'amount' ? <AmountText paise={n} variant="h2" decimals={2} bold />
          : <AppText variant="h2" tabular>{String(n)}</AppText>}
      </View>
    </FieldShell>
  );
};

/** type -> renderer. Add a new field type in ONE place. */
export const FIELD_REGISTRY: Record<FieldType, ComponentType<FieldRendererProps>> = {
  text: Text, textarea: Text, number: Number_, amount: Amount, date: Date_, datetime: Date_,
  select: Select_, multiselect: Multi, radio: Radio, checkbox: Check, switch: Switch_,
  photo: Photo, photos: Photos, barcode: Barcode, location: Location_, section: Section, computed: Computed,
};
