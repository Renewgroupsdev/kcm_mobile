import { AppConfig, DashboardWidget, FormSchema, NavigationItem, User } from '@/domain/models';
import { LoginResult, SelectOption } from '@/domain/models/views';

export interface AuthRepository {
  /** Logs in with phone + password. @throws ApiError UNAUTHORIZED */
  login(phone: string, password: string): Promise<LoginResult>;
  logout(): Promise<void>;
  /** Current user (permissions + scope). */
  me(): Promise<User>;
}

export interface ConfigRepository {
  /** Business thresholds (AppConfig). */
  getConfig(): Promise<AppConfig>;
  /** Menu / tabs allowed for the current user. */
  getNavigation(): Promise<NavigationItem[]>;
  getWidgets(): Promise<DashboardWidget[]>;
  /** Server-driven form definition. */
  getForm(id: string): Promise<FormSchema>;
  /** Dropdown source, e.g. "expense-categories" or "sites?scope=mine". */
  getMaster(typeWithQuery: string): Promise<SelectOption[]>;
}
