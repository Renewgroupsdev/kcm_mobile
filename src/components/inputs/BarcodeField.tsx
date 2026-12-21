import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { makeStyles } from '@/core/theme';
import { hasBarcodeScanner, scanBarcode } from '@/core/services/camera';
import { toast } from '@/core/ui/toastStore';
import { Button } from '../atoms/Button';
import { TextField } from './TextField';

export interface BarcodeFieldProps {
  label?: string;
  helper?: string;
  error?: string;
  required?: boolean;
  value?: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}

const useStyles = makeStyles(t => ({ gap: { height: t.spacing.sm, marginTop: -t.spacing.md } }));

/** Code input: type it or scan it (scanner is plugged in by the inventory module). */
export function BarcodeField({ label, helper, error, required, value, onChange, disabled }: BarcodeFieldProps) {
  const s = useStyles();
  const { t } = useTranslation();
  const scan = async () => {
    if (!hasBarcodeScanner()) {
      toast.info(t('field.noScanner'));
      return;
    }
    const code = await scanBarcode();
    if (code) {
      onChange(code);
    }
  };
  return (
    <View>
      <TextField
        label={label}
        helper={helper ?? t('field.scanHint')}
        error={error}
        required={required}
        value={value ?? ''}
        onChangeText={onChange}
        autoCapitalize="characters"
        readOnly={disabled}
      />
      <View style={s.gap} />
      <Button title={t('action.scan')} leftIcon="barcode-scan" variant="secondary" disabled={disabled} onPress={scan} />
    </View>
  );
}
