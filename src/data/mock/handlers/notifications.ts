import { errors } from '@/core/api/errors';
import { Route } from './types';

export const notificationRoutes: Route[] = [
  {
    method: 'GET', path: '/notifications',
    handler: ({ db, me }) => db.collection('notifications').where(n => n.userId === me().id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  },
  {
    method: 'POST', path: '/notifications/:id/read',
    handler: ({ db, me, params }) => {
      const n = db.collection('notifications').get(params.id);
      if (!n || n.userId !== me().id) {
        throw errors.notFound('notification');
      }
      return db.collection('notifications').update(n.id, { read: true });
    },
  },
  {
    method: 'POST', path: '/notifications/read-all',
    handler: ({ db, me }) => {
      const mine = db.collection('notifications').where(n => n.userId === me().id && !n.read);
      mine.forEach(n => db.collection('notifications').update(n.id, { read: true }));
      return { updated: mine.length };
    },
  },
  {
    method: 'DELETE', path: '/notifications/:id',
    handler: ({ db, me, params }) => {
      const n = db.collection('notifications').get(params.id);
      if (!n || n.userId !== me().id) {
        throw errors.notFound('notification');
      }
      db.collection('notifications').remove(n.id);
      return { id: n.id };
    },
  },
  {
    // Push registration: the mock stores the token; the real backend uses it to send FCM / APNs pushes.
    method: 'POST', path: '/devices/register',
    handler: ({ db, me, body }) => {
      const token = typeof body.token === 'string' ? body.token.trim() : '';
      if (!token || (body.platform !== 'android' && body.platform !== 'ios')) {
        throw errors.validation('validation.required', { field: 'token/platform' });
      }
      const col = db.collection('devices');
      const existing = col.where(d => d.token === token)[0];
      return existing ? col.update(existing.id, { userId: me().id, platform: body.platform }) : col.insert({ userId: me().id, token, platform: body.platform, registeredAt: new Date().toISOString() });
    },
  },
];
