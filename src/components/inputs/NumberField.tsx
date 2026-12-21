import React, { useEffect, useState } from 'react';
import { TextField, TextFieldProps } from './TextField';

export interface NumberFieldProps extends Omit<TextFieldProps, 'value' | 'onChangeText' | 'onChange' | 'keyboardType'> {
  value?: number;
  onChange: (v: number | undefined) => void;
  /** Max digits after the decimal point. Default 0. */
  decimals?: number;
  min?: number;
  max?: number;
}

/** Numeric input; emits number | undefined. Clamps nothing – validation lives in the form schema. */
export function NumberField({ value, onChange, decimals = 0, ...rest }: NumberFieldProps) {
  const [text, setText] = useState(value == null ? '' : String(value));

  useEffect(() => {
    // Keep text in sync when value is changed from outside (computed / reset).
    setText(prev => (Number(prev) === value || (prev === '' && value == null) ? prev : value == null ? '' : String(value)));
  }, [value]);

  const handle = (raw: string) => {
    const re = decimals > 0 ? new RegExp(`^\\d*\\.?\\d{0,${decimals}}$`) : /^\d*$/;
    if (!re.test(raw)) {
      return;
    }
    setText(raw);
    onChange(raw === '' || raw === '.' ? undefined : Number(raw));
  };

  return <TextField {...rest} value={text} onChangeText={handle} keyboardType={decimals > 0 ? 'decimal-pad' : 'number-pad'} />;
}
