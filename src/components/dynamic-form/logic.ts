import { diffHours } from '@/core/utils/date';
import { Condition, FieldSchema, FormContext, FormSchema, FormValues } from './types';

function isEmpty(v: unknown): boolean {
  return v == null || v === '' || (Array.isArray(v) && v.length === 0);
}

/** Evaluates a condition against current form values. */
export function evaluateCondition(cond: Condition | undefined, values: FormValues): boolean {
  if (!cond) {
    return true;
  }
  const v = values[cond.field];
  if (cond.notEmpty !== undefined && isEmpty(v) === cond.notEmpty) {
    return false;
  }
  if ('equals' in cond && v !== cond.equals) {
    return false;
  }
  if (cond.in && !cond.in.includes(v)) {
    return false;
  }
  return true;
}

/** Field is shown when permission allows and visibleWhen passes. */
export function isFieldVisible(f: FieldSchema, values: FormValues, permissions: string[]): boolean {
  if (f.permission && !permissions.includes(f.permission)) {
    return false;
  }
  return evaluateCondition(f.visibleWhen, values);
}

/** Field is required when `required` or `requiredWhen` passes. */
export function isFieldRequired(f: FieldSchema, values: FormValues): boolean {
  if (f.required) {
    return true;
  }
  return f.requiredWhen ? evaluateCondition(f.requiredWhen, values) : false;
}

/** Computes a derived value from other fields. Returns undefined if inputs are missing. */
export function computeValue(f: FieldSchema, values: FormValues): number | undefined {
  const c = f.computed;
  if (!c) {
    return undefined;
  }
  const nums = c.fields.map(k => values[k]);
  if (c.expression === 'diffHours') {
    const [a, b] = nums;
    return typeof a === 'string' && typeof b === 'string' ? diffHours(a, b) : undefined;
  }
  const n = nums.map(x => (typeof x === 'number' && !Number.isNaN(x) ? x : undefined));
  if (c.expression === 'sum') {
    return n.reduce<number>((acc, x) => acc + (x ?? 0), 0);
  }
  if (n.some(x => x === undefined)) {
    return undefined;
  }
  const [first, ...rest] = n as number[];
  if (c.expression === 'multiply') {
    return Math.round(rest.reduce((acc, x) => acc * x, first) * 100) / 100;
  }
  return rest.reduce((acc, x) => acc - x, first);
}

/** All non-section fields in order. */
export function flattenFields(schema: FormSchema): FieldSchema[] {
  return schema.sections.flatMap(s => s.fields);
}

/** Initial values from defaultValue; computed fields are filled afterwards. */
export function buildInitialValues(schema: FormSchema, initial: FormValues = {}): FormValues {
  const values: FormValues = {};
  for (const f of flattenFields(schema)) {
    if (f.defaultValue !== undefined) {
      values[f.key] = f.defaultValue;
    }
    if (f.type === 'switch' || f.type === 'checkbox') {
      values[f.key] ??= false;
    }
  }
  Object.assign(values, initial);
  for (const f of flattenFields(schema)) {
    if (f.type === 'computed') {
      values[f.key] = computeValue(f, values);
    }
  }
  return values;
}

export type { FormContext };
