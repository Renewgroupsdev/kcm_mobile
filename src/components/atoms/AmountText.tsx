import React from 'react';
import { ColorTokens, TypographyVariant } from '@/core/theme/tokens';
import { formatINR } from '@/core/utils/money';
import { AppText } from './AppText';

export interface AmountTextProps {
  /** Integer paise. */
  paise: number;
  variant?: TypographyVariant;
  decimals?: 0 | 2;
  compact?: boolean;
  /** auto: red when negative, green when positive. */
  tone?: 'auto' | 'none';
  color?: keyof ColorTokens;
  /** True when the user lacks `finance.amounts.view`: shows "••••". */
  hidden?: boolean;
  bold?: boolean;
}

/** Formats paise as Indian rupees with aligned digits. */
export function AmountText({
  paise, variant = 'body', decimals = 0, compact, tone = 'none', color = 'textPrimary', hidden, bold,
}: AmountTextProps) {
  let c: keyof ColorTokens = color;
  if (tone === 'auto' && !hidden) {
    c = paise < 0 ? 'danger' : paise > 0 ? 'success' : color;
  }
  return (
    <AppText variant={variant} color={c} tabular bold={bold} accessibilityLabel={hidden ? undefined : formatINR(paise, { decimals, compact })}>
      {hidden ? '••••' : formatINR(paise, { decimals, compact })}
    </AppText>
  );
}
