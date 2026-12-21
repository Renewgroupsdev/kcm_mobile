import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { Controller, Resolver, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { makeStyles } from '@/core/theme';
import { AppText } from '../atoms/AppText';
import { Button } from '../atoms/Button';
import { buildZodSchema } from './buildZodSchema';
import { buildInitialValues, computeValue, flattenFields, isFieldRequired, isFieldVisible } from './logic';
import { FIELD_REGISTRY } from './renderers';
import { FormContext, FormSchema, FormValues, ResolvedOption } from './types';

export interface DynamicFormProps {
  schema: FormSchema;
  /** Receives validated values (hidden / forbidden fields are removed). */
  onSubmit: (values: FormValues) => void | Promise<void>;
  initialValues?: FormValues;
  context: FormContext;
  /** External saving flag (e.g. mutation.isPending). */
  submitting?: boolean;
  /** Hide the built-in submit button (screen provides its own). */
  hideSubmit?: boolean;
}

const useStyles = makeStyles(t => ({
  section: { marginBottom: t.spacing.md },
  title: { marginBottom: t.spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  full: { width: '100%' },
  half: { width: '48%' },
  submit: { marginTop: t.spacing.md },
}));

/** "validation.min:5" -> translated text. Unknown messages fall back to "required". */
function useErrorText() {
  const { t } = useTranslation();
  return (msg?: string) => {
    if (!msg) {
      return undefined;
    }
    const [key, param] = msg.split(':');
    return key.startsWith('validation.') ? t(key, { value: param }) : t('validation.required');
  };
}

/** Renders a form from a JSON schema (react-hook-form + zod). */
export function DynamicForm({ schema, onSubmit, initialValues, context, submitting, hideSubmit }: DynamicFormProps) {
  const s = useStyles();
  const { t } = useTranslation();
  const errText = useErrorText();
  const { permissions, loadOptions } = context;

  const resolver = useMemo<Resolver<FormValues>>(
    () => (vals, ctx, opts) =>
      (zodResolver(buildZodSchema(schema, vals, permissions)) as unknown as Resolver<FormValues>)(vals, ctx, opts),
    [schema, permissions],
  );

  const { control, handleSubmit, setValue, getValues, formState } = useForm<FormValues>({
    defaultValues: buildInitialValues(schema, initialValues),
    resolver,
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  });
  const values = useWatch({ control }) as FormValues;
  const fields = useMemo(() => flattenFields(schema), [schema]);

  // Live computed fields.
  useEffect(() => {
    for (const f of fields) {
      if (f.type === 'computed') {
        const next = computeValue(f, values);
        if (next !== getValues(f.key)) {
          setValue(f.key, next, { shouldDirty: false });
        }
      }
    }
  }, [values, fields, getValues, setValue]);

  // Remote option lists.
  const [remote, setRemote] = useState<Record<string, ResolvedOption[]>>({});
  const [loadingSrc, setLoadingSrc] = useState<Record<string, boolean>>({});
  useEffect(() => {
    if (!loadOptions) {
      return;
    }
    let alive = true;
    const sources = Array.from(new Set(fields.map(f => f.optionsSource).filter((x): x is string => !!x)));
    sources.forEach(src => {
      setLoadingSrc(p => ({ ...p, [src]: true }));
      loadOptions(src)
        .then(list => alive && setRemote(p => ({ ...p, [src]: list })))
        .catch(() => alive && setRemote(p => ({ ...p, [src]: [] })))
        .finally(() => alive && setLoadingSrc(p => ({ ...p, [src]: false })));
    });
    return () => { alive = false; };
  }, [fields, loadOptions]);

  const optionsFor = (key: string): { list: ResolvedOption[]; loading: boolean } => {
    const f = fields.find(x => x.key === key);
    if (!f) {
      return { list: [], loading: false };
    }
    const local = (f.options ?? []).map(o => ({ value: o.value, label: t(o.labelKey) }));
    const src = f.optionsSource;
    return { list: src ? remote[src] ?? local : local, loading: !!(src && loadingSrc[src]) };
  };

  const busy = submitting || formState.isSubmitting;

  return (
    <View>
      {schema.sections.map((sec, si) => (
        <View key={si} style={s.section}>
          {sec.titleKey ? <AppText variant="h2" style={s.title}>{t(sec.titleKey)}</AppText> : null}
          <View style={s.grid}>
            {sec.fields.map(f => {
              if (!isFieldVisible(f, values, permissions)) {
                return null;
              }
              const Renderer = FIELD_REGISTRY[f.type];
              const { list, loading } = optionsFor(f.key);
              const required = isFieldRequired(f, values);
              return (
                <View key={f.key} style={f.colSpan === 1 ? s.half : s.full}>
                  <Controller
                    control={control}
                    name={f.key}
                    render={({ field, fieldState }) => (
                      <Renderer
                        field={f}
                        label={t(f.labelKey)}
                        helper={f.helperKey ? t(f.helperKey) : undefined}
                        placeholder={f.placeholderKey ? t(f.placeholderKey) : undefined}
                        error={errText(fieldState.error?.message)}
                        required={required}
                        value={field.value}
                        onChange={field.onChange}
                        disabled={!!f.readOnly || !!busy}
                        options={list}
                        optionsLoading={loading}
                      />
                    )}
                  />
                </View>
              );
            })}
          </View>
        </View>
      ))}
      {hideSubmit ? null : (
        <View style={s.submit}>
          <Button title={t(schema.submitLabelKey)} size="xl" loading={busy} onPress={handleSubmit(v => onSubmit(v))} fullWidth />
        </View>
      )}
    </View>
  );
}
