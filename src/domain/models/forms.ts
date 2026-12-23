/** Dynamic form schema (served by GET /forms/:id). */
export type FieldType =
  | 'text' | 'textarea' | 'number' | 'amount' | 'date' | 'datetime' | 'select' | 'multiselect'
  | 'radio' | 'checkbox' | 'switch' | 'photo' | 'photos' | 'barcode' | 'location' | 'section' | 'computed';

/** Condition on another field's value. */
export interface Condition {
  field: string;
  equals?: unknown;
  in?: unknown[];
  notEmpty?: boolean;
}

export interface FieldOption { value: string; labelKey: string }

export type ComputedExpression = 'sum' | 'multiply' | 'subtract' | 'diffHours';

export interface FieldSchema {
  key: string;
  type: FieldType;
  labelKey: string;
  placeholderKey?: string;
  helperKey?: string;
  required?: boolean;
  min?: number;
  max?: number;
  maxLength?: number;
  pattern?: string;
  options?: FieldOption[];
  /** e.g. 'masters/expense-categories'. Resolved through context.loadOptions. */
  optionsSource?: string;
  defaultValue?: unknown;
  visibleWhen?: Condition;
  requiredWhen?: Condition;
  /** Field hidden if the user lacks this permission. */
  permission?: string;
  computed?: { expression: ComputedExpression; fields: string[]; format?: 'amount' | 'number' };
  readOnly?: boolean;
  colSpan?: 1 | 2;
}

/** `collapsible`: the section starts closed (title = tap target). It opens by itself when a field in it is required, has a value or has an error. */
export interface FormSection { titleKey?: string; collapsible?: boolean; fields: FieldSchema[] }

export interface FormSchema {
  id: string;
  version: number;
  titleKey: string;
  submitLabelKey: string;
  sections: FormSection[];
}

