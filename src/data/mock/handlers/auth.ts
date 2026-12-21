import { errors } from '@/core/api/errors';
import { AppConfig, User } from '@/domain/models';
import { Route } from './types';
import { str } from './util';

/** Role (any) and permission (all) filter shared by navigation and widgets. */
const allowed = (x: { roles?: User['roles']; permissions: string[] }, u: User): boolean =>
  (!x.roles || x.roles.some(r => u.roles.includes(r))) && x.permissions.every(p => u.permissions.includes(p));

export const authRoutes: Route[] = [
  {
    method: 'POST', path: '/auth/login', public: true,
    handler: ({ db, body }) => {
      const phone = str(body.phone, 'phone');
      const password = str(body.password, 'password');
      const acc = db.collection('accounts').where(a => a.phone === phone)[0];
      if (!acc || acc.password !== password) {
        throw errors.unauthorized('auth.invalidCredentials');
      }
      const user = db.collection('users').get(acc.id) as User;
      return { token: user.id, user, expiresAt: new Date(Date.now() + 12 * 3600 * 1000).toISOString() };
    },
  },
  { method: 'POST', path: '/auth/logout', handler: () => ({ ok: true }) },
  { method: 'GET', path: '/me', handler: ({ me }) => me() },
  {
    method: 'GET', path: '/me/navigation',
    handler: ({ db, me }) => {
      const u = me();
      return db.collection('navigation').where(n => allowed(n, u)).sort((a, b) => a.order - b.order);
    },
  },
  { method: 'GET', path: '/config', handler: ({ db }): AppConfig => {
    const { id, ...cfg } = db.collection('config').get('app') as AppConfig & { id: string };
    void id;
    return cfg;
  } },
  {
    method: 'GET', path: '/dashboard/widgets',
    handler: ({ db, me }) => {
      const u = me();
      return db.collection('widgets').where(w => allowed(w, u)).sort((a, b) => a.order - b.order);
    },
  },
  {
    method: 'GET', path: '/forms/:id',
    handler: ({ db, params }) => {
      const f = db.collection('forms').get(params.id);
      if (!f) {
        throw errors.notFound('form');
      }
      return f;
    },
  },
  {
    method: 'GET', path: '/masters/:type',
    handler: ({ db, params, me }) => {
      const u = me();
      const t = params.type;
      const opt = <T>(list: T[], value: (x: T) => string, label: (x: T) => string) => list.map(x => ({ value: value(x), label: label(x) }));
      if (t === 'sites') {
        return opt(db.collection('sites').where(s => u.scope.siteIds === '*' || u.scope.siteIds.includes(s.id)), s => s.id, s => s.name);
      }
      if (t === 'vehicles') {
        return db.collection('vehicles').where(v => v.status !== 'SOLD' && (u.scope.vehicleIds === '*' || u.scope.vehicleIds.includes(v.id)))
          .map(v => ({ value: v.id, label: `${v.name}${v.regNo ? ` (${v.regNo})` : ''}`, meta: { tankCapacityL: v.tankCapacityL } }));
      }
      if (t === 'items') {
        return opt(db.collection('items').all(), i => i.id, i => `${i.description} (${i.code})`);
      }
      if (t === 'employees') {
        return opt(db.collection('employees').all(), e => e.id, e => e.name);
      }
      if (t === 'stores') {
        return opt(db.collection('stores').all(), s => s.id, s => s.name);
      }
      if (t === 'issue-targets') {
        return [
          ...opt(db.collection('employees').all(), e => e.id, e => e.name),
          ...opt(db.collection('vehicles').where(v => v.status !== 'SOLD'), v => v.id, v => v.name),
          ...opt(db.collection('sites').all(), s => s.id, s => s.name),
        ];
      }
      const m = db.collection('masters').get(t);
      if (!m) {
        throw errors.notFound('master');
      }
      return m.items.map(i => ({ value: i.value, labelKey: i.labelKey }));
    },
  },
];
