import React, { PropsWithChildren } from 'react';
import { View } from 'react-native';
import { makeStyles } from '@/core/theme';
import { AppText } from '../atoms/AppText';

export interface FieldShellProps extends PropsWithChildren {
  label?: string;
  helper?: string;
  /** Already translated error. */
  error?: string;
  required?: boolean;
}

const useStyles = makeStyles(t => ({
  wrap: { marginBottom: t.spacing.lg },
  label: { marginBottom: t.spacing.xs },
}));

/** Label + control + helper/error wrapper shared by every input. */
export function FieldShell({ label, helper, error, required, children }: FieldShellProps) {
  const s = useStyles();
  return (
    <View style={s.wrap}>
      {label ? (
        <AppText variant="bodySmall" bold color="textSecondary" style={s.label}>
          {label}{required ? ' *' : ''}
        </AppText>
      ) : null}
      {children}
      {error ? (
        <AppText variant="caption" color="danger" accessibilityLiveRegion="polite">{error}</AppText>
      ) : helper ? (
        <AppText variant="caption" color="textMuted">{helper}</AppText>
      ) : null}
    </View>
  );
}
