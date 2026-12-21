import React, { useState } from 'react';
import { TextInput, TextInputProps, View } from 'react-native';
import { makeStyles, useTheme } from '@/core/theme';
import { AppText } from '../atoms/AppText';
import { FieldShell } from './FieldShell';

export interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  helper?: string;
  error?: string;
  required?: boolean;
  /** Text shown before the input, e.g. "₹". */
  prefix?: string;
  readOnly?: boolean;
}

const useStyles = makeStyles(t => ({
  box: { minHeight: t.touch.minTouch + 4, flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderRadius: t.radius.md, paddingHorizontal: t.spacing.md, backgroundColor: t.colors.surface },
  input: { flex: 1, fontSize: t.typography.body.fontSize, color: t.colors.textPrimary, paddingVertical: t.spacing.sm },
  multi: { minHeight: 96, alignItems: 'flex-start' },
  prefix: { marginRight: t.spacing.xs },
}));

/** Text input with label, helper, error and optional prefix. */
export function TextField({ label, helper, error, required, prefix, readOnly, multiline, ...rest }: TextFieldProps) {
  const s = useStyles();
  const c = useTheme().colors;
  const [focus, setFocus] = useState(false);
  const border = error ? c.danger : focus ? c.accent : c.border;
  return (
    <FieldShell label={label} helper={helper} error={error} required={required}>
      <View style={[s.box, multiline && s.multi, { borderColor: border, backgroundColor: readOnly ? c.surfaceAlt : c.surface }]}>
        {prefix ? <AppText color="textSecondary" style={s.prefix}>{prefix}</AppText> : null}
        <TextInput
          {...rest}
          multiline={multiline}
          editable={!readOnly && rest.editable !== false}
          accessibilityLabel={rest.accessibilityLabel ?? label}
          placeholderTextColor={c.textMuted}
          onFocus={e => { setFocus(true); rest.onFocus?.(e); }}
          onBlur={e => { setFocus(false); rest.onBlur?.(e); }}
          style={s.input}
        />
      </View>
    </FieldShell>
  );
}
