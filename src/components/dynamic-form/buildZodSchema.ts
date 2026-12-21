import { z, ZodType } from 'zod';
import { FieldSchema, FormSchema, FormValues } from './types';
import { flattenFields, isFieldRequired, isFieldVisible } from './logic';

/** Validation message = i18n key, optionally with ":param" (e.g. "validation.min:5"). */
const REQ = 'validation.required';

const photo = z.object({
  uri: z.string().min(1),
  capturedAt: z.string(),
  lat: z.number().optional(),
  lng: z.number().optional(),
});

function baseType(f: FieldSchema, required: boolean): ZodType {
  switch (f.type) {
    case 'text':
    case 'textarea':
    case 'barcode': {
      let s = z.string();
      if (f.maxLength) {
        s = s.max(f.maxLength, `validation.maxLength:${f.maxLength}`);
      }
      if (f.pattern) {
        s = s.regex(new RegExp(f.pattern), 'validation.pattern');
      }
      return required ? s.min(1, REQ) : s.optional().or(z.literal(''));
    }
    case 'number':
    case 'amount': {
      let n = z.number({ error: required ? REQ : 'validation.number' });
      if (f.min !== undefined) {
        n = n.min(f.min, `validation.min:${f.min}`);
      }
      if (f.max !== undefined) {
        n = n.max(f.max, `validation.max:${f.max}`);
      }
      return required ? n : n.optional();
    }
    case 'date':
    case 'datetime':
    case 'select':
    case 'radio':
      return required ? z.string({ error: REQ }).min(1, REQ) : z.string().optional();
    case 'multiselect':
      return required ? z.array(z.string(), { error: REQ }).min(1, REQ) : z.array(z.string()).optional();
    case 'checkbox':
    case 'switch':
      return required ? z.boolean().refine(v => v === true, REQ) : z.boolean().optional();
    case 'photo':
      return required ? photo : photo.optional();
    case 'photos':
      return required ? z.array(photo, { error: REQ }).min(1, REQ) : z.array(photo).optional();
    case 'location':
      return (required
        ? z.object({ lat: z.number(), lng: z.number(), accuracy: z.number().optional() }, { error: REQ })
        : z.object({ lat: z.number(), lng: z.number(), accuracy: z.number().optional() }).optional());
    case 'computed':
      return z.number().optional();
    default:
      return z.unknown();
  }
}

/**
 * Builds a zod object for the CURRENT values: hidden / forbidden fields are dropped,
 * `requiredWhen` is resolved against `values`.
 */
export function buildZodSchema(schema: FormSchema, values: FormValues, permissions: string[]) {
  const shape: Record<string, ZodType> = {};
  for (const f of flattenFields(schema)) {
    if (f.type === 'section' || !isFieldVisible(f, values, permissions)) {
      continue;
    }
    shape[f.key] = baseType(f, f.type === 'computed' ? false : isFieldRequired(f, values));
  }
  return z.object(shape);
}
