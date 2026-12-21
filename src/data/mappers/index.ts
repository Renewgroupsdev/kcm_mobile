import { LoginResult, SelectOption } from '@/domain/models/views';
import { ResolvedOption } from '@/components/dynamic-form/types';

/**
 * DTO -> domain mappers. The mock server and the future real server share the same DTO shape,
 * so mapping here is where any later difference (snake_case, string dates...) gets absorbed.
 */
export const mapLoginResult = (dto: LoginResult): LoginResult => ({ token: dto.token, user: dto.user, expiresAt: dto.expiresAt });

/** Server option -> form option (label from the server, or translated by the caller via labelKey). */
export const mapOption = (o: SelectOption, translate: (key: string) => string): ResolvedOption => ({
  value: o.value, label: o.label ?? (o.labelKey ? translate(o.labelKey) : o.value),
});

/** Strips undefined query values. */
export const cleanQuery = <T extends Record<string, string | number | boolean | undefined>>(q: T): Record<string, string | number | boolean> =>
  Object.fromEntries(Object.entries(q).filter(([, v]) => v !== undefined && v !== '')) as Record<string, string | number | boolean>;
