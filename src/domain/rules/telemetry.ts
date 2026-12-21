import { isInsidePolygon } from '@/core/services/location/geo';
import { startOfDayIST } from '@/core/utils/date';
import { AlertType, GeoPoint, ISODate, TrackingReading, VehicleType } from '@/domain/models';

/** Alerts that describe a state lasting a while: ONE per vehicle per IST day. */
const EPISODE: AlertType[] = ['LEFT_SITE', 'WRONG_SITE', 'LOW_FUEL', 'NO_READINGS', 'FUEL_BILL_DIFF', 'ENGINE_ON_OUTSIDE_TIME', 'ENGINE_OFF_DURING_TIME', 'MOVED_OUTSIDE_TIME'];

/** Start of the event window used in the dedupe key (episode types: day start; point events: the reading time). */
export function eventWindowStart(type: AlertType, ts: ISODate): ISODate {
  return EPISODE.includes(type) ? startOfDayIST(ts) : ts;
}

export interface AlertCandidate { type: AlertType; at: ISODate; location: GeoPoint; details: string; eventWindowStart: ISODate; siteId?: string }

export interface DetectInput {
  vehicleType: VehicleType;
  tankL: number;
  /** Today's readings up to `now`, oldest first. */
  readings: TrackingReading[];
  now: ISODate;
  /** Site the vehicle is allocated to today, with its boundary. */
  site?: { id: string; boundary: GeoPoint[] };
  otherSites: { id: string; boundary: GeoPoint[] }[];
  /** Today's allocated window. */
  allocated?: { start: ISODate; end: ISODate };
  cfg: { dropAlertLitres: number; lowFuelPercent: number; noSignalMinutes: number };
  /** Engine off this long during the allocated window raises ENGINE_OFF_DURING_TIME. */
  offDuringMinutes?: number;
}

const mins = (a: ISODate, b: ISODate): number => (Date.parse(b) - Date.parse(a)) / 60_000;
const pt = (r: TrackingReading): GeoPoint => ({ lat: r.lat, lng: r.lng });
const NON_ROAD: VehicleType[] = ['CRANE', 'JCB', 'POCLAIN'];

/**
 * Pure alert detection over one vehicle's readings. Safe to run on every tick: each event has a stable
 * eventWindowStart, so the dedupe key is the same and only ONE alert is ever created.
 */
export function detectAlerts(i: DetectInput): AlertCandidate[] {
  const out: AlertCandidate[] = [];
  const rs = i.readings;
  const last = rs[rs.length - 1];
  const add = (type: AlertType, r: TrackingReading | undefined, details: string, ts?: ISODate) => {
    const at = ts ?? r?.ts ?? i.now;
    out.push({ type, at, location: r ? pt(r) : { lat: 0, lng: 0 }, details, eventWindowStart: eventWindowStart(type, at), siteId: i.site?.id });
  };
  const inWindow = (ts: ISODate) => !i.allocated || (ts >= i.allocated.start && ts <= i.allocated.end);

  if (i.site) {
    const site = i.site;
    for (let k = 1; k < rs.length; k++) {
      if (isInsidePolygon(pt(rs[k - 1]), site.boundary) && !isInsidePolygon(pt(rs[k]), site.boundary)) {
        add('LEFT_SITE', rs[k], 'Left the project site boundary without approval');
        break;
      }
    }
    const wrong = rs.find(r => !isInsidePolygon(pt(r), site.boundary) && i.otherSites.some(o => isInsidePolygon(pt(r), o.boundary)));
    if (wrong) {
      add('WRONG_SITE', wrong, 'Vehicle is inside a site it is not allocated to');
    }
  }

  if (i.allocated) {
    const movedOut = rs.find(r => r.speed > 0 && !inWindow(r.ts));
    if (movedOut) {
      add('MOVED_OUTSIDE_TIME', movedOut, 'Vehicle moved outside the allocated time');
    }
    const onOut = rs.find((r, k) => r.ignitionOn && !(k > 0 && rs[k - 1].ignitionOn) && !inWindow(r.ts));
    if (onOut) {
      add('ENGINE_ON_OUTSIDE_TIME', onOut, 'Engine switched on outside the allocated time');
    }
    if (NON_ROAD.includes(i.vehicleType) && last && inWindow(last.ts)) {
      let offSince: TrackingReading | undefined;
      for (const r of rs) {
        if (!inWindow(r.ts)) { continue; }
        offSince = r.ignitionOn ? undefined : offSince ?? r;
        if (offSince && mins(offSince.ts, r.ts) >= (i.offDuringMinutes ?? 120)) {
          add('ENGINE_OFF_DURING_TIME', r, 'Engine has been off for a long time during the allocated hours');
          break;
        }
      }
    }
  }

  // Fuel drop: more than the limit within 15 minutes (3 readings); one alert at the first reading that crosses it.
  const dropAt = (k: number): number => (k < 1 ? 0 : Math.max(...rs.slice(Math.max(0, k - 3), k).map(x => x.fuelLitres)) - rs[k].fuelLitres);
  for (let k = 1; k < rs.length; k++) {
    if (dropAt(k) > i.cfg.dropAlertLitres && dropAt(k - 1) <= i.cfg.dropAlertLitres) {
      const engineOff = !rs[k].ignitionOn && !rs[k - 1].ignitionOn;
      add(engineOff ? 'FUEL_DROP_ENGINE_OFF' : 'FUEL_DROP', rs[k], `Fuel dropped ${Math.round(dropAt(k))} L${engineOff ? ' while engine was off' : ''}`);
    }
  }

  if (last) {
    const pct = i.tankL ? (last.fuelLitres / i.tankL) * 100 : 100;
    if (pct < i.cfg.lowFuelPercent) {
      add('LOW_FUEL', last, `Fuel at ${Math.round(pct)}% (${Math.round(last.fuelLitres)} L of ${i.tankL} L)`);
    }
    if (mins(last.ts, i.now) > i.cfg.noSignalMinutes) {
      add('NO_READINGS', last, `No device readings since ${last.ts}`, last.ts);
    }
  }
  return out;
}

export interface FuelBillCheck { billLitres: number; sensorLitres: number; difference: number; ok: boolean }

/** Diesel bill vs the litres the sensor saw going in. */
export function fuelBillCheck(billLitres: number, sensorLitres: number, toleranceL: number): FuelBillCheck {
  const d = Math.abs(billLitres - sensorLitres);
  const diff = d > toleranceL ? Math.round(d * 10) / 10 : 0;
  return { billLitres, sensorLitres, difference: diff, ok: diff === 0 };
}

export type MapStatus = 'MOVING' | 'STOPPED' | 'ALERT' | 'NO_SIGNAL' | 'NO_DEVICE';

/** Marker colour group: alert wins over everything but a missing device. */
export function mapStatus(v: { status: 'ONLINE' | 'NO_SIGNAL' | 'NO_DEVICE'; speed: number; hasOpenAlert: boolean }): MapStatus {
  if (v.status === 'NO_DEVICE') { return 'NO_DEVICE'; }
  if (v.hasOpenAlert) { return 'ALERT'; }
  if (v.status === 'NO_SIGNAL') { return 'NO_SIGNAL'; }
  return v.speed > 0 ? 'MOVING' : 'STOPPED';
}

export type AlertGroup = 'GPS' | 'FUEL' | 'IGNITION' | 'DEVICE';
const GROUPS: Record<AlertType, AlertGroup> = {
  LEFT_SITE: 'GPS', WRONG_SITE: 'GPS', MOVED_OUTSIDE_TIME: 'GPS',
  FUEL_DROP: 'FUEL', FUEL_DROP_ENGINE_OFF: 'FUEL', FUEL_BILL_DIFF: 'FUEL', LOW_FUEL: 'FUEL',
  ENGINE_ON_OUTSIDE_TIME: 'IGNITION', ENGINE_OFF_DURING_TIME: 'IGNITION', NO_READINGS: 'DEVICE',
};
export const alertGroup = (t: AlertType): AlertGroup => GROUPS[t];

/** Minutes since the last reading, or null when there is none. */
export function minutesSince(ts: ISODate | null, now: ISODate): number | null {
  return ts ? Math.max(0, Math.round(mins(ts, now))) : null;
}

export interface Stop { at: ISODate; until: ISODate; minutes: number; lat: number; lng: number }

/** Stops: the vehicle stays within ~30 m for at least `minMinutes`. */
export function findStops(rs: TrackingReading[], minMinutes = 10, radiusM = 30): Stop[] {
  const out: Stop[] = [];
  const dist = (a: GeoPoint, b: GeoPoint) => Math.hypot((a.lat - b.lat) * 111_000, (a.lng - b.lng) * 111_000 * Math.cos((a.lat * Math.PI) / 180));
  let k = 0;
  while (k < rs.length) {
    let j = k;
    while (j + 1 < rs.length && dist(pt(rs[k]), pt(rs[j + 1])) <= radiusM) { j++; }
    const m = mins(rs[k].ts, rs[j].ts);
    if (m >= minMinutes) {
      out.push({ at: rs[k].ts, until: rs[j].ts, minutes: Math.round(m), lat: rs[k].lat, lng: rs[k].lng });
    }
    k = j + 1;
  }
  return out;
}

/** Route length in km (haversine over consecutive points). */
export function routeKm(points: GeoPoint[]): number {
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  let km = 0;
  for (let k = 1; k < points.length; k++) {
    const a = points[k - 1];
    const b = points[k];
    const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
    const seg = 2 * R * Math.asin(Math.sqrt(h));
    km += seg < 0.015 ? 0 : seg; // under 15 m is GPS noise, not movement
  }
  return Math.round(km * 10) / 10;
}

/** Douglas-Peucker simplification; `toleranceM` in metres (~10 m for map polylines). */
export function simplifyRoute(points: GeoPoint[], toleranceM = 10): GeoPoint[] {
  if (points.length < 3) { return points; }
  const kx = 111_000 * Math.cos((points[0].lat * Math.PI) / 180);
  const xy = points.map(p => ({ x: p.lng * kx, y: p.lat * 111_000 }));
  const keep = new Array<boolean>(points.length).fill(false);
  keep[0] = true;
  keep[points.length - 1] = true;
  const stack: [number, number][] = [[0, points.length - 1]];
  while (stack.length) {
    const [s, e] = stack.pop() as [number, number];
    const dx = xy[e].x - xy[s].x;
    const dy = xy[e].y - xy[s].y;
    const len = Math.hypot(dx, dy);
    let max = 0;
    let idx = -1;
    for (let k = s + 1; k < e; k++) {
      const d = len === 0 ? Math.hypot(xy[k].x - xy[s].x, xy[k].y - xy[s].y) : Math.abs(dy * xy[k].x - dx * xy[k].y + xy[e].x * xy[s].y - xy[e].y * xy[s].x) / len;
      if (d > max) { max = d; idx = k; }
    }
    if (idx >= 0 && max > toleranceM) {
      keep[idx] = true;
      stack.push([s, idx], [idx, e]);
    }
  }
  return points.filter((_, k) => keep[k]);
}
