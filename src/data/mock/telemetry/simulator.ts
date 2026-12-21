import { P } from '@/core/permissions/permissions';
import { istDate, nowISO, startOfDayIST } from '@/core/utils/date';
import { TrackingAlert, TrackingReading, Vehicle } from '@/domain/models';
import { dedupeKey, detectAlerts, shouldCreate } from '@/domain/rules';
import { MockDatabase } from '../db';
import { notify } from '../handlers/util';
import { advanceClock, simNow } from './clock';
import { TelemetryAlertEvent, TelemetrySource } from './TelemetrySource';

const STEP_MS = 5 * 60_000;
export interface SimSettings { speed: number; paused: boolean; intervalMs: number }
export const simSettings: SimSettings = { speed: 1, paused: false, intervalMs: 15_000 };

/** Standard working window 09:00-17:00 IST when no assignment exists for today. */
function defaultWindow(now: string): { start: string; end: string } {
  const d = Date.parse(startOfDayIST(now));
  return { start: new Date(d + 9 * 3_600_000).toISOString(), end: new Date(d + 17 * 3_600_000).toISOString() };
}

/** Readings of one vehicle for the IST day of `now`, up to `now`. */
export function todaysReadings(db: MockDatabase, vehicleId: string, now: string): TrackingReading[] {
  const day = istDate(now);
  return db.collection('readings').where(r => r.vehicleId === vehicleId && r.ts <= now && istDate(r.ts) === day).sort((a, b) => a.ts.localeCompare(b.ts));
}

/** Recipients: roles in config.alertRecipients for the type; site in-charge only when the alert is on his site. */
function recipients(db: MockDatabase, a: TrackingAlert): string[] {
  const cfg = db.collection('config').get('app')?.alertRecipients ?? {};
  const roles = cfg[a.type] ?? cfg.DEFAULT ?? ['MD'];
  return db.collection('users').where(u =>
    u.permissions.includes(P.ALERT_VIEW) && u.roles.some(r => roles.includes(r)) && (u.scope.siteIds === '*' || !a.siteId || u.scope.siteIds.includes(a.siteId)),
  ).map(u => u.id);
}

/** Runs the alert rules for every device vehicle and inserts NEW alerts only (dedupe key = one alert per event). */
export function runAlertDetection(db: MockDatabase, now: string = simNow()): TelemetryAlertEvent[] {
  const cfg = db.collection('config').get('app');
  if (!cfg) { return []; }
  const created: TelemetryAlertEvent[] = [];
  const sites = db.collection('sites').all();
  const today = istDate(now);
  db.collection('vehicles').where(v => !!v.devices.gps && v.status !== 'SOLD').forEach((v: Vehicle) => {
    const readings = todaysReadings(db, v.id, now);
    const asg = db.collection('assignments').where(a => a.vehicleId === v.id && istDate(a.allocatedStart) === today)[0];
    const siteId = asg?.siteId ?? v.currentAssignment?.siteId;
    const site = sites.find(s => s.id === siteId);
    const cands = detectAlerts({
      vehicleType: v.type, tankL: v.tankCapacityL, readings, now,
      site: site ? { id: site.id, boundary: site.boundary } : undefined,
      otherSites: sites.filter(s => s.id !== siteId && s.status === 'RUNNING').map(s => ({ id: s.id, boundary: s.boundary })),
      allocated: asg ? { start: asg.allocatedStart, end: asg.allocatedEnd } : v.currentAssignment ? defaultWindow(now) : undefined,
      cfg: { ...cfg.fuel, ...cfg.tracking },
    });
    cands.forEach(c => {
      const key = dedupeKey({ vehicleId: v.id, type: c.type, eventWindowStart: c.eventWindowStart });
      if (!shouldCreate(db.collection('alerts').all(), { dedupeKey: key })) { return; }
      const alert = db.collection('alerts').insert({ type: c.type, vehicleId: v.id, siteId: c.siteId, at: c.at, location: c.location, details: c.details, status: 'OPEN', dedupeKey: key });
      notify(db, recipients(db, alert), 'ALERT', 'notification.alert.new', { vehicle: v.name, type: c.type }, 'alert', alert.id);
      created.push({ alert, vehicleName: v.name, siteName: site?.name });
    });
  });
  return created;
}

/** Mock telemetry: seeded scripts reveal themselves as the simulated clock advances; beyond them stopped vehicles keep reporting. */
export class MockTelemetrySimulator implements TelemetrySource {
  private timer: ReturnType<typeof setInterval> | null = null;
  private listeners = new Set<(e: TelemetryAlertEvent) => void>();
  /** Vehicles whose device is dead (last seeded reading well before the end of the script). */
  private silent = new Set<string>();

  constructor(private db: MockDatabase) {}

  start(): void {
    if (this.timer) { return; }
    const cutoff = startOfDayIST(nowISO());
    this.db.collection('vehicles').all().forEach(v => {
      const rs = this.db.collection('readings').where(r => r.vehicleId === v.id && r.ts >= cutoff).sort((a, b) => b.ts.localeCompare(a.ts));
      const end = this.db.collection('readings').where(r => r.ts >= cutoff).reduce((m, r) => (r.ts > m ? r.ts : m), '');
      if (rs[0] && end && Date.parse(end) - Date.parse(rs[0].ts) > 60 * 60_000) { this.silent.add(v.id); }
    });
    this.timer = setInterval(() => { if (!simSettings.paused) { this.tick(); } }, simSettings.intervalMs);
  }

  stop(): void {
    if (this.timer) { clearInterval(this.timer); }
    this.timer = null;
  }

  onAlert(cb: (e: TelemetryAlertEvent) => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  tick(): TelemetryAlertEvent[] {
    advanceClock(STEP_MS * simSettings.speed);
    const now = simNow();
    this.extendReadings(now);
    const created = runAlertDetection(this.db, now);
    created.forEach(e => this.listeners.forEach(l => l(e)));
    return created;
  }

  /** Beyond the seeded script: append stopped, engine-off readings every 5 min (insert only). */
  private extendReadings(now: string): void {
    this.db.collection('vehicles').where(v => !!v.devices.gps && !this.silent.has(v.id)).forEach(v => {
      const rs = this.db.collection('readings').where(r => r.vehicleId === v.id).sort((a, b) => b.ts.localeCompare(a.ts));
      const last = rs[0];
      if (!last) { return; }
      let t = Date.parse(last.ts) + STEP_MS;
      let n = 0;
      while (t <= Date.parse(now) && n < 300) {
        this.db.collection('readings').insert({ vehicleId: v.id, ts: new Date(t).toISOString(), lat: last.lat, lng: last.lng, speed: 0, fuelLitres: last.fuelLitres, ignitionOn: false });
        t += STEP_MS;
        n++;
      }
    });
  }
}
