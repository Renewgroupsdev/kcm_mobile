export * from './db';
export * from './handlers';
export { seedDatabase, formLabelsEn } from './seed';

import { mockDb } from './db';

/** Demo credentials for the login screen's "Demo users" chips (dev builds only). */
export function demoLogins(): { id: string; name: string; role: string; phone: string; password: string }[] {
  return mockDb.collection('accounts').all().map(a => {
    const u = mockDb.collection('users').get(a.id);
    return { id: a.id, name: u?.name ?? a.phone, role: u?.roles[0] ?? '', phone: a.phone, password: a.password };
  });
}
