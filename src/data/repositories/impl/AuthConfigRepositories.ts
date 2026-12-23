import { api, EP } from '@/core/api';
import { AppConfig, DashboardWidget, FormSchema, NavigationItem, User } from '@/domain/models';
import { LoginResult, SelectOption } from '@/domain/models/views';
import { mapLoginResult } from '@/data/mappers';
import { AuthRepository, ConfigRepository } from '../interfaces';

export class ApiAuthRepository implements AuthRepository {
  async login(phone: string, password: string) {
    return mapLoginResult(await api.post<LoginResult>(EP.login, { phone, password }));
  }
  async logout() {
    await api.post<void>(EP.logout);
  }
  me() {
    return api.get<User>(EP.me);
  }
}

export class ApiConfigRepository implements ConfigRepository {
  getConfig() { return api.get<AppConfig>(EP.config); }
  getNavigation() { return api.get<NavigationItem[]>(EP.myNavigation); }
  getWidgets() { return api.get<DashboardWidget[]>(EP.widgets); }
  getForm(id: string) { return api.get<FormSchema>(EP.form(id)); }
  getMaster(typeWithQuery: string) {
    const [type, qs] = typeWithQuery.replace(/^masters\//, '').split('?');
    const query = qs ? Object.fromEntries(new URLSearchParams(qs).entries()) : undefined;
    return api.get<SelectOption[]>(EP.masters(type), query);
  }
}
