import { errors } from '@/core/api/errors';
import { P } from '@/core/permissions';
import { nowISO } from '@/core/utils/date';
import { canEditGadar, gadarDateError, gadarNumber } from '@/domain/rules';
import { GadarErection } from '@/domain/models';
import { GadarErectionView, GadarSummary } from '@/domain/models/views';
import { MockDatabase } from '../db';
import { Route } from './types';
import { inScope } from './util';

const view = (db: MockDatabase, g: GadarErection, userId: string): GadarErectionView => ({
  ...g, siteName: db.collection('sites').get(g.siteId)?.name ?? '', vehicleName: db.collection('vehicles').get(g.vehicleId)?.name ?? '',
  number: gadarNumber(g.serial, new Date(g.date).getFullYear()), canEdit: canEditGadar(g, userId, nowISO()),
});

/** Validates the entry fields; returns the cleaned values. */
function validate(db: MockDatabase, body: Record<string, unknown>, closeDay: number, siteIds: '*' | string[], editing?: GadarErection) {
  const siteId = String(body.siteId ?? '');
  const site = db.collection('sites').get(siteId);
  if (!site || !db.collection('vehicles').get(String(body.vehicleId ?? ''))) {
    throw errors.validation('validation.required', { field: 'siteId/vehicleId' });
  }
  if (!inScope(siteIds, siteId)) {
    throw errors.forbidden();
  }
  const date = typeof body.date === 'string' ? body.date : nowISO();
  const dateErr = gadarDateError(date, nowISO(), closeDay);
  if (dateErr) {
    throw errors.validation(dateErr === 'future' ? 'gadar.err.future' : 'gadar.err.locked');
  }
  const gadarCount = Number(body.gadarCount);
  const totalDays = Number(body.totalDays);
  const totalTons = Math.round(Number(body.totalTons) * 100) / 100;
  if (!Number.isInteger(gadarCount) || gadarCount < 1 || !(totalDays >= 1) || !(totalTons > 0)) {
    throw errors.validation('validation.number');
  }
  const available = db.collection('gadars').count(g => g.siteId === siteId);
  if (gadarCount > available) {
    throw errors.validation('gadar.err.available', { n: available });
  }
  return {
    date, siteId, vehicleId: String(body.vehicleId), gadarCount, totalDays, totalTons,
    remark: typeof body.remark === 'string' && body.remark ? body.remark : editing?.remark, photo: (body.photo as GadarErection['photo']) ?? editing?.photo,
  };
}

export const gadarRoutes: Route[] = [
  { method: 'GET', path: '/gadars', permissions: [P.GADAR_VIEW], handler: ({ db }) => db.collection('gadars').all() },
  {
    method: 'GET', path: '/gadars/summary', permissions: [P.GADAR_VIEW],
    handler: ({ db }): GadarSummary => {
      const all = db.collection('gadars').all();
      const sites = db.collection('sites').where(s => s.status === 'RUNNING');
      return {
        total: all.length, atStore: all.filter(g => !g.siteId).length,
        perSite: sites.map(s => ({ siteId: s.id, siteName: s.name, count: all.filter(g => g.siteId === s.id).length })),
      };
    },
  },
  {
    method: 'GET', path: '/gadar-erections', permissions: [P.GADAR_VIEW],
    handler: ({ db, me }) => {
      const u = me();
      return db.collection('gadarErections').where(g => inScope(u.scope.siteIds, g.siteId)).sort((a, b) => b.date.localeCompare(a.date)).map(g => view(db, g, u.id));
    },
  },
  {
    method: 'POST', path: '/gadar-erections', permissions: [P.GADAR_CREATE],
    handler: ({ db, me, body }) => {
      const u = me();
      const cfg = db.collection('config').get('app');
      const v = validate(db, body, cfg?.monthCloseDay ?? 15, u.scope.siteIds);
      const year = new Date().getFullYear();
      const serial = Number(db.nextNumber('GE', year).split('/').pop());
      return view(db, db.collection('gadarErections').insert({ ...v, serial, enteredBy: u.id, createdAt: nowISO() }), u.id);
    },
  },
  {
    // Same-day edit by the creator only; afterwards the entry is read-only.
    method: 'PUT', path: '/gadar-erections/:id', permissions: [P.GADAR_CREATE],
    handler: ({ db, me, params, body }) => {
      const u = me();
      const g = db.collection('gadarErections').get(params.id);
      if (!g) {
        throw errors.notFound('gadar entry');
      }
      if (!canEditGadar(g, u.id, nowISO())) {
        throw errors.forbidden('gadar.err.readOnly');
      }
      const cfg = db.collection('config').get('app');
      return view(db, db.collection('gadarErections').update(g.id, validate(db, body, cfg?.monthCloseDay ?? 15, u.scope.siteIds, g)), u.id);
    },
  },
];
