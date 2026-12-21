import React from 'react';
import { fromPaise, toPaise } from '@/core/utils/money';
import { NumberField, NumberFieldProps } from './NumberField';

export interface AmountFieldProps extends Omit<NumberFieldProps, 'decimals' | 'prefix'> {
  /** Integer paise in, integer paise out. */
}

/** Rupee input. Shows rupees, stores integer paise. */
export function AmountField({ value, onChange, ...rest }: AmountFieldProps) {
  return (
    <NumberField
      {...rest}
      prefix="₹"
      decimals={2}
      value={value == null ? undefined : fromPaise(value)}
      onChange={r => onChange(r == null ? undefined : toPaise(r))}
    />
  );
}
