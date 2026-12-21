import { errors } from '@/core/api/errors';
import { P } from '@/core/permissions';
import { daysBetween, istDate, nowISO } from '@/core/utils/date';
import { billDifference, dedupeKey, eventWindowStart, findStops, routeKm, shouldCreate, simplifyRoute } from '@/domain/rules';
import { DailyTrackingSummary, Photo, User, Vehicle } from '@/domain/models';
import { DayHistory, MapLayers } from '@/domain/models/views';
import { MockDatabase } from '../db';
import { simNow } from '../telemetry/clock';
import { todaysReadings } from '../telemetry/simulator';
import { liveOf } from './trackingLive';
import { Route } from './types';
import { canSeeVehicle, inScope, notify, num, str, usersWithPermission } from './util';

export { liveOf } from './trackingLive';

export function needVehicle(db: MockDatabase, id: string, user: User): Vehicle {
  const v = db.collection('vehicles').get(id);
  if (!v) {
    throw errors.notFound('vehicle');
  }
  if (!canSeeVehicle(user, v)) {
    throw errors.forbidden();
  }
  return v;
}

const HOURS_TYPES = ['CRANE', 'POCLAIN'];

export const trackingRoutes: Route[] = [
  {
    method: 'GET', path: '/tracking/fleet', permissions: [P.TRACKING_VIEW],
    handler: ({ db, me, query }) => {
      const u = me();
      const q = String(query.search ?? '').trim().toLowerCase();
      return db.collection('vehicles')
        .where(v => !!v.devices.gps && v.status !== 'SOLD' && canSeeVehicle(u, v) && (!q || [v.name, v.regNo ?? '', v.chassisNo].some(s => s.toLowerCase().includes(q))))
        .map(v => liveOf(db, v))
        .filter(f => (!query.siteId || f.siteId === query.siteId) && (!query.status || f.mapStatus === query.status));
    },
  },
  {
    // Site boundaries + store / branch markers for the Fleet map (only sites in the user's scope).
    method: 'GET', path: '/tracking/map-layers', permissions: [P.TRACKING_VIEW],
    handler: ({ db, me }): MapLayers => {
      const u = me();
      return {
        sites: db.collection('sites').where(s => s.status === 'RUNNING' && inScope(u.scope.siteIds, s.id)).map(s => ({ id: s.id, name: s.name, center: s.center, boundary: s.boundary })),
        places: [
          ...db.collection('stores').where(s => s.type !== 'SITE_STORE').map(s => ({ id: s.id, name: s.name, kind: 'STORE' as const, lat: s.location.lat, lng: s.location.lng })),
          ...db.collection('branches').all().map(b => ({ id: b.id, name: b.name, kind: 'BRANCH' as const, lat: b.location.lat, lng: b.location.lng })),
        ],
      };
    },
  },
  {
    method: 'GET', path: '/tracking/devices/offline', permissions: [P.TRACKING_VIEW],
    handler: ({ db, me }) => {
      const u = me();
      return db.collection('vehicles').where(v => !!v.devices.gps && canSeeVehicle(u, v)).map(v => liveOf(db, v)).filter(f => f.status !== 'ONLINE');
    },
  },
  {
    method: 'GET', path: '/tracking/vehicles/:id/live', permissions: [P.TRACKING_VIEW],
    handler: ({ db, me, params }) => {
      const v = needVehicle(db, params.id, me());
      const todays = todaysReadings(db, v.id, simNow());
      return { ...liveOf(db, v), route: simplifyRoute(todays.map(r => ({ lat: r.lat, lng: r.lng })), 10), alerts: db.collection('alerts').where(a => a.vehicleId === v.id && istDate(a.at) === istDate(simNow())).sort((a, b) => b.at.localeCompare(a.at)) };
    },
  },
  {
    // Today = built from readings (immutable); past dates = stored daily summary. No summary -> 404.
    method: 'GET', path: '/tracking/vehicles/:id/day', permissions: [P.TRACKING_VIEW],
    handler: ({ db, me, params, query }): DayHistory => {
      const v = needVehicle(db, params.id, me());
      const now = simNow();
      const date = typeof query.date === 'string' ? query.date : now;
      const site = db.collection('sites').get(v.currentAssignment?.siteId ?? '');
      const photosOf = (d: string): Photo[] => db.collection('workLogs').where(l => l.vehicleId === v.id && istDate(l.startTime) === istDate(d)).flatMap(l => [l.startPhoto, l.endPhoto].filter((p): p is Photo => !!p));
      const alertsOf = (d: string) => db.collection('alerts').where(a => a.vehicleId === v.id && istDate(a.at) === istDate(d));
      const base = { highlightHours: HOURS_TYPES.includes(v.type), siteName: site?.name, workPhotos: photosOf(date), alerts: alertsOf(date) };
      if (istDate(date) === istDate(now)) {
        const rs = todaysReadings(db, v.id, now);
        const live = liveOf(db, v, now);
        const pts = rs.map(r => ({ lat: r.lat, lng: r.lng }));
        const summary: DailyTrackingSummary = {
          id: `live-${v.id}`, vehicleId: v.id, date: now, siteId: v.currentAssignment?.siteId, route: simplifyRoute(pts, 10), distanceKm: routeKm(pts), engineSpans: live.engineSpans, engineHours: live.engineHoursToday,
          fuelStart: live.fuelStartToday, fuelFilled: live.fuelFilledToday, fuelUsed: live.fuelUsedToday, fuelEnd: live.fuelLevel, litresPerHour: live.litresPerHour, arrivalAt: live.arrivalAt,
        };
        const fills = rs.flatMap((r, i) => (i && r.fuelLitres - rs[i - 1].fuelLitres > 5 ? [{ ts: r.ts, litres: Math.round((r.fuelLitres - rs[i - 1].fuelLitres) * 10) / 10 }] : []));
        return { ...base, summary, readings: rs, stops: findStops(rs, 10), fills, allocatedHours: live.allocatedHours, extraHours: live.extraHours };
      }
      const s = db.collection('dailySummaries').where(x => x.vehicleId === v.id && daysBetween(x.date, date) === 0)[0];
      if (!s) {
        throw errors.notFound('summary');
      }
      const allocated = 8;
      return { ...base, summary: s, readings: [], stops: [], fills: s.fuelFilled > 0 ? [{ ts: s.date, litres: s.fuelFilled }] : [], allocatedHours: allocated, extraHours: Math.max(0, Math.round((s.engineHours - allocated) * 10) / 10) };
    },
  },
  {
    // Diesel bill vs sensor: a difference above tolerance raises ONE FUEL_BILL_DIFF alert (dedupe key).
    method: 'POST', path: '/diesel-bills', permissions: [P.DIESEL_ENTRY],
    handler: ({ db, me, body }) => {
      const u = me();
      const v = needVehicle(db, str(body.vehicleId, 'vehicleId'), u);
      const litres = num(body.litres, 'litres', 1);
      if (litres > v.tankCapacityL) {
        throw errors.validation('validation.max', { value: v.tankCapacityL });
      }
      const rate = num(body.rate, 'rate', 1);
      const date = typeof body.date === 'string' ? body.date : nowISO();
      const photo = body.photo as Photo | undefined;
      if (!photo?.uri) {
        throw errors.validation('validation.photoRequired');
      }
      const bill = db.collection('dieselBills').insert({
        vehicleId: v.id, date, litres, rate, amount: Math.round(litres * rate), station: str(body.station, 'station'), photo: { ...photo, serverReceivedAt: nowISO() },
      });
      const cfg = db.collection('config').get('app');
      const live = liveOf(db, v, nowISO());
      const diff = billDifference(litres, live.fuelFilledToday, cfg?.fuel.billToleranceLitres ?? 2);
      if (diff > 0 && live.fuelFilledToday > 0) {
        const candidate = { vehicleId: v.id, type: 'FUEL_BILL_DIFF' as const, eventWindowStart: eventWindowStart('FUEL_BILL_DIFF', date) };
        const key = dedupeKey(candidate);
        if (shouldCreate(db.collection('alerts').all(), { dedupeKey: key })) {
          const alert = db.collection('alerts').insert({
            type: 'FUEL_BILL_DIFF', vehicleId: v.id, siteId: v.currentAssignment?.siteId, at: nowISO(), location: { lat: live.lat ?? 0, lng: live.lng ?? 0 },
            details: `Diesel bill ${litres} L, sensor filled ${live.fuelFilledToday} L – difference ${diff} L`, status: 'OPEN', dedupeKey: key,
          });
          notify(db, usersWithPermission(db, P.ALERT_VIEW), 'ALERT', 'notification.alert.new', { vehicle: v.name, type: 'FUEL_BILL_DIFF' }, 'alert', alert.id);
        }
      }
      return { bill, difference: diff };
    },
  },
];
