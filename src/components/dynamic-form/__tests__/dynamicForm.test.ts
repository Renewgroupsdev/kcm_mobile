import { buildZodSchema } from '../buildZodSchema';
import { buildInitialValues, computeValue, evaluateCondition, isFieldRequired, isFieldVisible } from '../logic';
import { FormSchema } from '../types';

const schema: FormSchema = {
  id: 'expense', version: 1, titleKey: 't', submitLabelKey: 's',
  sections: [
    {
      fields: [
        { key: 'category', type: 'select', labelKey: 'c', required: true, options: [{ value: 'OTHER', labelKey: 'o' }, { value: 'FUEL', labelKey: 'f' }] },
        { key: 'note', type: 'text', labelKey: 'n', visibleWhen: { field: 'category', equals: 'OTHER' }, requiredWhen: { field: 'category', equals: 'OTHER' } },
        { key: 'qty', type: 'number', labelKey: 'q', required: true, min: 1, max: 100 },
        { key: 'rate', type: 'amount', labelKey: 'r', required: true },
        { key: 'total', type: 'computed', labelKey: 't', computed: { expression: 'multiply', fields: ['qty', 'rate'], format: 'amount' } },
        { key: 'secret', type: 'amount', labelKey: 's', permission: 'finance.amounts.view' },
      ],
    },
  ],
};

describe('conditions', () => {
  it('equals / in / notEmpty', () => {
    expect(evaluateCondition({ field: 'a', equals: 1 }, { a: 1 })).toBe(true);
    expect(evaluateCondition({ field: 'a', equals: 1 }, { a: 2 })).toBe(false);
    expect(evaluateCondition({ field: 'a', in: [1, 2] }, { a: 2 })).toBe(true);
    expect(evaluateCondition({ field: 'a', notEmpty: true }, { a: '' })).toBe(false);
    expect(evaluateCondition({ field: 'a', notEmpty: true }, { a: 'x' })).toBe(true);
    expect(evaluateCondition(undefined, {})).toBe(true);
  });
  it('visibility honours permission and visibleWhen', () => {
    const [, note, , , , secret] = schema.sections[0].fields;
    expect(isFieldVisible(note, { category: 'FUEL' }, [])).toBe(false);
    expect(isFieldVisible(note, { category: 'OTHER' }, [])).toBe(true);
    expect(isFieldVisible(secret, {}, [])).toBe(false);
    expect(isFieldVisible(secret, {}, ['finance.amounts.view'])).toBe(true);
  });
  it('requiredWhen', () => {
    const note = schema.sections[0].fields[1];
    expect(isFieldRequired(note, { category: 'OTHER' })).toBe(true);
    expect(isFieldRequired(note, { category: 'FUEL' })).toBe(false);
  });
});

describe('computed', () => {
  const f = (expression: 'sum' | 'multiply' | 'subtract' | 'diffHours', fields: string[]) =>
    ({ key: 'x', type: 'computed' as const, labelKey: 'x', computed: { expression, fields } });
  it('multiply qty x rate', () => {
    expect(computeValue(schema.sections[0].fields[4], { qty: 20, rate: 90000 })).toBe(1800000);
    expect(computeValue(schema.sections[0].fields[4], { qty: 20 })).toBeUndefined();
  });
  it('sum ignores empty', () => expect(computeValue(f('sum', ['a', 'b']), { a: 5 })).toBe(5));
  it('subtract (fuel used style)', () => expect(computeValue(f('subtract', ['a', 'b', 'c']), { a: 180, b: 60, c: 110 })).toBe(10));
  it('diffHours', () =>
    expect(computeValue(f('diffHours', ['s', 'e']), { s: '2026-11-05T03:30:00Z', e: '2026-11-05T12:00:00Z' })).toBe(8.5));
  it('initial values fill computed', () => {
    expect(buildInitialValues(schema, { qty: 2, rate: 500 }).total).toBe(1000);
  });
});

describe('buildZodSchema', () => {
  const ok = { category: 'FUEL', qty: 5, rate: 1000 };
  it('accepts valid and strips hidden fields', () => {
    const r = buildZodSchema(schema, ok, []).safeParse({ ...ok, note: 'x', secret: 5 });
    expect(r.success).toBe(true);
    expect(r.success && 'note' in r.data).toBe(false);
    expect(r.success && 'secret' in r.data).toBe(false);
  });
  it('required', () => {
    const r = buildZodSchema(schema, {}, []).safeParse({});
    expect(r.success).toBe(false);
    const keys = !r.success ? r.error.issues.map(i => i.path[0]) : [];
    expect(keys).toEqual(expect.arrayContaining(['category', 'qty', 'rate']));
    expect(!r.success && r.error.issues[0].message).toBe('validation.required');
  });
  it('min / max', () => {
    expect(buildZodSchema(schema, ok, []).safeParse({ ...ok, qty: 0 }).success).toBe(false);
    const r = buildZodSchema(schema, ok, []).safeParse({ ...ok, qty: 101 });
    expect(!r.success && r.error.issues[0].message).toBe('validation.max:100');
  });
  it('requiredWhen makes note mandatory only for OTHER', () => {
    const v = { ...ok, category: 'OTHER' };
    expect(buildZodSchema(schema, v, []).safeParse(v).success).toBe(false);
    expect(buildZodSchema(schema, v, []).safeParse({ ...v, note: 'tea' }).success).toBe(true);
  });
  it('permission-gated field included only when allowed', () => {
    const r = buildZodSchema(schema, ok, ['finance.amounts.view']).safeParse({ ...ok, secret: 7 });
    expect(r.success && r.data.secret).toBe(7);
  });
  it('pattern + maxLength', () => {
    const s: FormSchema = { ...schema, sections: [{ fields: [{ key: 'reg', type: 'text', labelKey: 'r', required: true, pattern: '^[A-Z]{2}\\d{2}$', maxLength: 4 }] }] };
    expect(buildZodSchema(s, {}, []).safeParse({ reg: 'TN07' }).success).toBe(true);
    expect(buildZodSchema(s, {}, []).safeParse({ reg: 'tn07' }).success).toBe(false);
  });
  it('photo shape', () => {
    const s: FormSchema = { ...schema, sections: [{ fields: [{ key: 'p', type: 'photo', labelKey: 'p', required: true }] }] };
    expect(buildZodSchema(s, {}, []).safeParse({}).success).toBe(false);
    expect(buildZodSchema(s, {}, []).safeParse({ p: { uri: 'file://a.jpg', capturedAt: '2026-11-05T03:30:00Z', lat: 1, lng: 2 } }).success).toBe(true);
  });
});
