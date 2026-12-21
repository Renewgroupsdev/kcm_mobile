import { MockDatabase } from '../db';
import { dedupeKey, engineHours, eventWindowStart, fuelUsed, litresPerHour } from '@/domain/rules';
import { AlertType, DailyTrackingSummary, DieselBill, GeoPoint, TrackingAlert, TrackingReading } from '@/domain/models';
import { ID, siteCenters } from './ids';
import { at, rand, rs } from './helpers';

type Span = [string, string];
interface Profile {
  id: string; home: GeoPoint; spans: Span[]; fuel0: number; burnPerHour: number; tank: number;
  /** position override by minute-of-day */
  pos?: (m: number) => GeoPoint;
  /** extra fuel change (litres, added when minute >= m) */
  steps?: [number, number][];
  stopAfter?: number; // last reading minute
}

const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const lerp = (a: GeoPoint, b: GeoPoint, f: number): GeoPoint => ({ lat: a.lat + (b.lat - a.lat) * f, lng: a.lng + (b.lng - a.lng) * f });
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/** Point `fraction` along a road that bends away from the straight line (via a waypoint `bendM` metres off the middle). */
function bend(a: GeoPoint, b: GeoPoint, f: number, bendM: number): GeoPoint {
  const kx = 111_000 * Math.cos((a.lat * Math.PI) / 180);
  const dx = (b.lng - a.lng) * kx;
  const dy = (b.lat - a.lat) * 111_000;
  const len = Math.hypot(dx, dy);
  const w = { lat: (a.lat + b.lat) / 2 + ((dx / len) * bendM) / 111_000, lng: (a.lng + b.lng) / 2 - ((dy / len) * bendM) / kx };
  return f < 0.5 ? lerp(a, w, f * 2) : lerp(w, b, f * 2 - 1);
}

const main = siteCenters.main;
const s1 = siteCenters.site1;
const s2 = siteCenters.site2;

const profiles: Profile[] = [
  { id: ID.craneA, home: s1, spans: [['09:00', '13:00'], ['14:00', '18:30']], fuel0: 120, burnPerHour: 70 / 8.5, tank: 200, steps: [[mins('13:30'), 60]] },
  { id: ID.truckB, home: s2, spans: [['07:30', '09:10'], ['17:00', '18:40']], fuel0: 250, burnPerHour: 14, tank: 300,
    pos: m => (m < mins('07:30') ? main : m < mins('09:10') ? bend(main, s2, clamp01((m - mins('07:30')) / 100), 10_300) : m < mins('17:00') ? s2 : m < mins('18:40') ? bend(s2, main, clamp01((m - mins('17:00')) / 100), 10_300) : main) },
  { id: ID.jcbC, home: s1, spans: [['09:00', '13:00'], ['14:00', '17:05']], fuel0: 100, burnPerHour: 6, tank: 120,
    pos: m => (m < mins('16:20') ? s1 : lerp(s1, { lat: s1.lat, lng: s1.lng + 0.016 }, clamp01((m - mins('16:20')) / 30))) },
  { id: ID.craneD, home: s2, spans: [['09:00', '13:00'], ['14:00', '17:00']], fuel0: 150, burnPerHour: 12, tank: 180, steps: [[mins('13:30'), -25]] },
  { id: ID.poclainG, home: s2, spans: [['09:00', '13:00'], ['14:00', '17:00'], ['19:05', '19:40']], fuel0: 200, burnPerHour: 9, tank: 250 },
  { id: ID.poclainH, home: s1, spans: [['09:00', '11:00']], fuel0: 180, burnPerHour: 9, tank: 250, stopAfter: mins('11:00') },
  { id: ID.truckE, home: main, spans: [], fuel0: 140, burnPerHour: 0, tank: 280 },
  { id: ID.jcbF, home: main, spans: [], fuel0: 17, burnPerHour: 0, tank: 120 },
];

const inSpan = (m: number, spans: Span[]) => spans.some(([a, b]) => m >= mins(a) && m < mins(b));
const onHoursBefore = (m: number, spans: Span[]) =>
  spans.reduce((s, [a, b]) => s + Math.max(0, Math.min(m, mins(b)) - mins(a)) / 60, 0);

/** Immutable readings for today (06:00–20:00, every 5 min) for 8 vehicles, 30-day summaries, alerts, diesel bills. */
export function seedTracking(db: MockDatabase): void {
  const readings: TrackingReading[] = [];
  for (const p of profiles) {
    for (let m = mins('06:00'); m <= mins('20:00'); m += 5) {
      if (p.stopAfter !== undefined && m > p.stopAfter) {
        break;
      }
      const base = p.pos ? p.pos(m) : p.home;
      const j = (rand(m + p.id.length) - 0.5) * 0.00008;
      const steps = (p.steps ?? []).reduce((s, [sm, v]) => s + (m >= sm + 5 ? v : 0), 0);
      const fuel = Math.max(0, p.fuel0 - p.burnPerHour * onHoursBefore(m, p.spans) + steps);
      const on = inSpan(m, p.spans);
      readings.push({
        id: `rd-${p.id}-${hhmm(m).replace(':', '')}`, vehicleId: p.id, ts: at(hhmm(m)), lat: base.lat + j, lng: base.lng + j,
        speed: p.pos && on && p.pos(m + 5) !== p.pos(m) ? 28 + Math.round(rand(m) * 12) : 0, fuelLitres: Math.round(fuel * 10) / 10, ignitionOn: on,
      });
    }
  }
  db.collection('readings').insertMany(readings);

  // Daily summaries – last 30 days.
  const sums: DailyTrackingSummary[] = [];
  for (const p of profiles) {
    for (let d = 1; d <= 30; d++) {
      if (!p.spans.length) {
        continue;
      }
      const jit = Math.round(rand(d * 13 + p.id.length) * 25);
      const spans = [
        { on: at(hhmm(mins('09:00') + jit), -d), off: at('13:00', -d) },
        { on: at('14:00', -d), off: at(hhmm(mins('17:00') + Math.round(rand(d * 5) * 90)), -d) },
      ];
      const hours = engineHours(spans);
      const used = Math.round(hours * p.burnPerHour * 10) / 10;
      const filled = d % 6 === 0 ? 60 : 0;
      const start = Math.min(p.tank, 100 + Math.round(rand(d) * 60));
      const end = Math.max(0, start + filled - used);
      sums.push({
        id: `sum-${p.id}-${d}`, vehicleId: p.id, date: at('00:00', -d), siteId: p.home === s1 ? ID.site1 : p.home === s2 ? ID.site2 : undefined,
        arrivalAt: spans[0].on, leftAt: spans[1].off, route: [p.home, lerp(p.home, main, 0.02), p.home], distanceKm: p.id === ID.truckB ? 48 : Math.round(rand(d) * 6),
        engineSpans: spans, engineHours: hours, fuelStart: start, fuelFilled: filled, fuelUsed: fuelUsed(start, filled, end), fuelEnd: Math.round(end * 10) / 10,
        litresPerHour: litresPerHour(used, hours),
      });
    }
  }
  db.collection('dailySummaries').insertMany(sums);

  const mkAlert = (n: number, type: AlertType, vehicleId: string, time: string, dayOff: number, siteId: string | undefined, loc: GeoPoint, details: string, extra: Partial<TrackingAlert> = {}): TrackingAlert => {
    const when = at(time, dayOff);
    return { id: `al-${n}`, type, vehicleId, siteId, at: when, location: loc, details, status: 'OPEN', dedupeKey: dedupeKey({ vehicleId, type, eventWindowStart: eventWindowStart(type, when) }), ...extra };
  };
  const alerts: TrackingAlert[] = [
    mkAlert(1, 'FUEL_BILL_DIFF', ID.craneA, '19:00', 0, ID.site1, s1, 'Diesel bill 75 L, sensor filled 60 L – difference 15 L'),
    mkAlert(2, 'ENGINE_ON_OUTSIDE_TIME', ID.poclainG, '19:05', 0, ID.site2, s2, 'Engine switched on at 07:05 PM, allocated time is 09:00 AM – 05:00 PM'),
    mkAlert(3, 'NO_READINGS', ID.poclainH, '11:35', 0, ID.site1, s1, 'No device readings since 11:00 AM'),
    mkAlert(4, 'LEFT_SITE', ID.jcbC, '16:20', 0, ID.site1, { lat: s1.lat, lng: s1.lng + 0.004 }, 'Left Project site 1 – Oragadam boundary without approval'),
    mkAlert(5, 'FUEL_DROP_ENGINE_OFF', ID.craneD, '13:35', 0, ID.site2, s2, 'Fuel dropped 25 L while engine was off', { status: 'REASON_GIVEN', reason: 'Fuel transferred to Truck B', remark: 'Informed site in-charge', reasonBy: ID.uSite, reasonAt: at('14:10') }),
    mkAlert(6, 'LOW_FUEL', ID.jcbF, '06:00', 0, undefined, main, 'Fuel at 14% (17 L of 120 L)'),
    mkAlert(7, 'MOVED_OUTSIDE_TIME', ID.truckE, '22:10', -1, undefined, main, 'Vehicle moved at 10:10 PM, outside allocated time', { status: 'CLOSED', reason: 'Driver took truck for tyre repair', reasonBy: ID.uSite, reasonAt: at('09:00') }),
  ];
  db.collection('alerts').insertMany(alerts);

  const bills: DieselBill[] = [
    { id: 'db-1', vehicleId: ID.craneA, date: at('13:20'), litres: 75, rate: rs(92), amount: rs(75 * 92), station: 'Indian Oil Bunk – Oragadam', photo: undefined },
    { id: 'db-2', vehicleId: ID.craneA, date: at('13:10', -6), litres: 60, rate: rs(91), amount: rs(60 * 91), station: 'Indian Oil Bunk – Oragadam' },
    { id: 'db-3', vehicleId: ID.truckB, date: at('07:00', -2), litres: 120, rate: rs(92), amount: rs(120 * 92), station: 'HP Bunk – Sriperumbudur' },
  ];
  db.collection('dieselBills').insertMany(bills);
}
