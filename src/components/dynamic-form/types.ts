import { GeoPoint, PhotoValue } from '@/domain/models/media';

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

export interface FormSection { titleKey?: string; fields: FieldSchema[] }

export interface FormSchema {
  id: string;
  version: number;
  titleKey: string;
  submitLabelKey: string;
  sections: FormSection[];
}

export interface ResolvedOption { value: string; label: string }

export interface FormContext {
  permissions: string[];
  /** Injected by the ViewModel (repository call). The form never imports repositories. */
  loadOptions?: (source: string) => Promise<ResolvedOption[]>;
}

export type FormValues = Record<string, unknown>;

export type { GeoPoint, PhotoValue };
