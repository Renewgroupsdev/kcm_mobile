import { GeoPoint, PhotoValue } from '@/domain/models/common';

export * from '@/domain/models/forms';

export interface ResolvedOption { value: string; label: string }

export interface FormContext {
  permissions: string[];
  /** Injected by the ViewModel (repository call). The form never imports repositories. */
  loadOptions?: (source: string) => Promise<ResolvedOption[]>;
}

export type FormValues = Record<string, unknown>;

export type { GeoPoint, PhotoValue };
