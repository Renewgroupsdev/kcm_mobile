import { IconName } from '../atoms/Icon';

export type CellFormat = 'amount' | 'date' | 'status' | 'text';

export interface CellConfig { key: string; format: CellFormat }
export interface MetaFieldConfig { key: string; labelKey: string; format: CellFormat }

export interface ListConfig {
  titleField: string;
  subtitleField?: string;
  rightTopField?: CellConfig;
  rightBottomField?: CellConfig;
  metaFields?: MetaFieldConfig[];
  statusField?: string;
  leadingIcon?: IconName | { field: string; map: Record<string, IconName> };
  /** field key -> permission needed to see it; otherwise shown as "••••". */
  permissionByField?: Record<string, string>;
  /** Group rows under section headers by this field. */
  groupBy?: string;
}

export type ListRow = { id: string } & Record<string, unknown>;
