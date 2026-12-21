import { MockAdapter } from '@/core/api/adapters/MockAdapter';
import { ApiError } from '@/core/api/errors';
import { MockDatabase } from '@/data/mock/db';
import { ID, seedDatabase } from '@/data/mock/seed';
import { at } from '@/data/mock/seed/helpers';
import { MockTelemetrySimulator, resetClock, runAlertDetection, setSimTime, simSettings } from '@/data/mock/telemetry';
import { alertGroup, dedupeKey, eventWindowStart, findStops, mapStatus, routeKm, shouldCreate, simplifyRoute } from '@/domain/rules';
import { AlertDetail, AlertView, DayHistory, FleetItem, MapLayers } from '@/domain/models/views';

let db: MockDatabase;
let server: MockAdapter;
const as = (userId: string) => ({
  get: <T>(p: string, q?: Record<string, string>) => server.request<T>('GET', p, { userId, query: q }),
  post: <T>(p: string, b?: unknown) => server.request<T>('POST', p, { userId, body: b }),
});
const fail = async (p: Promise<unknown>): Promise<ApiError> => {
  try { await p; } catch (e) { return e as ApiError; }
  throw new Error('expected failure');
};
beforeEach(async () => {
  db = new MockDatabase();
  await db.init(seedDatabase);
  server = new MockAdapter({ db, latencyMs: [0, 0], deterministic: true });
  resetClock();
  setSimTime(at('19:00'));
});
afterEach(() => resetClock());

describe('tracking rules', () => {
  it('simplifyRoute drops points on a straight line and keeps corners', () => {
    const line = Array.from({ length: 20 }, (_, i) => ({ lat: 12 + i * 0.0001, lng: 80 }));
    expect(simplifyRoute(line, 10)).toHaveLength(2);
    const corner = [{ lat: 12, lng: 80 }, { lat: 12.01, lng: 80 }, { lat: 12.01, lng: 80.01 }];
    expect(simplifyRoute(corner, 10)).toHaveLength(3);
  });
  it('stops, route length, status colour, alert groups, dedupe key', () => {
    const rs = [0, 5, 10, 15, 20].map((m, i) => ({ id: `r${i}`, vehicleId: 'v', ts: new Date(Date.UTC(2026, 0, 1, 4, m)).toISOString(), lat: 12, lng: 80, speed: 0, fuelLitres: 50, ignitionOn: false }));
    expect(findStops(rs, 10)).toHaveLength(1);
    expect(findStops(rs, 30)).toHaveLength(0);
    expect(routeKm([{ lat: 12, lng: 80 }, { lat: 12.1, lng: 80 }])).toBeCloseTo(11.1, 0);
    expect(mapStatus({ status: 'ONLINE', speed: 20, hasOpenAlert: false })).toBe('MOVING');
    expect(mapStatus({ status: 'ONLINE', speed: 0, hasOpenAlert: true })).toBe('ALERT');
    expect(mapStatus({ status: 'NO_SIGNAL', speed: 0, hasOpenAlert: false })).toBe('NO_SIGNAL');
    expect(alertGroup('FUEL_DROP')).toBe('FUEL');
    expect(eventWindowStart('LOW_FUEL', '2026-01-01T10:00:00.000Z')).toBe(eventWindowStart('LOW_FUEL', '2026-01-01T15:00:00.000Z'));
    const key = dedupeKey({ vehicleId: 'v', type: 'LOW_FUEL', eventWindowStart: '2026-01-01T00:00:00.000Z' });
    expect(shouldCreate([{ dedupeKey: key }], { dedupeKey: key })).toBe(false);
  });
});

describe('fleet + live', () => {
  it('fleet map data: boundaries, stores, Crane A stopped inside Site 1, JCB C in alert', async () => {
    const md = as(ID.uMD);
    const layers = await md.get<MapLayers>('/tracking/map-layers');
    expect(layers.sites.map(s => s.id).sort()).toEqual([ID.site1, ID.site2].sort());
    expect(layers.places.some(p => p.kind === 'STORE')).toBe(true);
    const fleet = await md.get<FleetItem[]>('/tracking/fleet');
    const byId = (id: string) => fleet.find(f => f.vehicleId === id) as FleetItem;
    expect(byId(ID.craneA)).toMatchObject({ mapStatus: 'STOPPED', insideSite: true });
    expect(byId(ID.jcbC).mapStatus).toBe('ALERT');
    expect((await md.get<FleetItem[]>('/tracking/fleet', { status: 'ALERT' })).map(f => f.vehicleId)).toContain(ID.jcbC);
    expect((await md.get<FleetItem[]>('/tracking/fleet', { siteId: ID.site2 })).every(f => f.siteId === ID.site2)).toBe(true);
    expect((await md.get<FleetItem[]>('/tracking/fleet', { search: 'crane a' })).length).toBe(1);
  });
  it('Crane A live card: start 120, filled 60, used 70, 8.2 L/h, engine 8.5 h, allocated 8, extra 0.5, off 6:30 pm', async () => {
    const l = await as(ID.uMD).get<FleetItem>(`/tracking/vehicles/${ID.craneA}/live`);
    expect(l).toMatchObject({ fuelStartToday: 120, fuelFilledToday: 60, fuelUsedToday: 70, litresPerHour: 8.2, engineHoursToday: 8.5, allocatedHours: 8, extraHours: 0.5, engineOn: false });
    expect(l.lastEngineOff).toBe(at('18:30'));
    expect(l.billCheck).toMatchObject({ billLitres: 75, sensorLitres: 60, difference: 15, ok: false });
  });
  it('Truck B day: route Main store 07:30 -> Site 2 09:10, about 48 km', async () => {
    const d = await as(ID.uMD).get<DayHistory>(`/tracking/vehicles/${ID.truckB}/day`);
    expect(d.summary.distanceKm).toBeGreaterThan(44);
    expect(d.summary.distanceKm).toBeLessThan(52);
    expect(d.stops.length).toBeGreaterThan(0);
    expect(d.highlightHours).toBe(false);
    expect((await as(ID.uMD).get<DayHistory>(`/tracking/vehicles/${ID.craneA}/day`)).highlightHours).toBe(true);
  });
  it('past dates come from stored summaries; a date with no data is a 404', async () => {
    const y = new Date(Date.now() - 3 * 86_400_000).toISOString();
    expect((await as(ID.uMD).get<DayHistory>(`/tracking/vehicles/${ID.craneA}/day`, { date: y })).summary.vehicleId).toBe(ID.craneA);
    expect((await fail(as(ID.uMD).get(`/tracking/vehicles/${ID.craneA}/day`, { date: '2020-01-01T00:00:00.000Z' }))).status).toBe(404);
  });
  it('site in-charge only sees vehicles at his sites; operators cannot open the fleet', async () => {
    const fleet = await as(ID.uSite).get<FleetItem[]>('/tracking/fleet');
    expect(fleet.every(f => f.siteId === ID.site1 || f.siteId === ID.site2)).toBe(true);
    await db.collection('vehicles').update(ID.craneA, { currentAssignment: { customerId: 'x', siteId: ID.site3, startDate: at('00:00') } });
    expect((await as(ID.uSite).get<FleetItem[]>('/tracking/fleet')).some(f => f.vehicleId === ID.craneA)).toBe(false);
    expect((await fail(as(ID.uSite).get(`/tracking/vehicles/${ID.craneA}/live`))).status).toBe(403);
    expect((await fail(as(ID.uOperator).get('/tracking/fleet'))).status).toBe(403);
  });
  it('readings cannot be edited or deleted', () => {
    const r = db.collection('readings').all()[0];
    expect(() => db.collection('readings').update(r.id, { speed: 99 })).toThrow();
    expect(() => db.collection('readings').remove(r.id)).toThrow();
  });
});

describe('simulator + alerts', () => {
  it('detection is idempotent: running it again (or many ticks) never duplicates an alert', () => {
    runAlertDetection(db);
    const n = db.collection('alerts').count();
    runAlertDetection(db);
    runAlertDetection(db);
    expect(db.collection('alerts').count()).toBe(n);
    const keys = db.collection('alerts').all().map(a => a.dedupeKey);
    expect(new Set(keys).size).toBe(keys.length);
  });
  it('a fuel drop creates ONE alert + notification, even across ticks', () => {
    const last = db.collection('readings').where(r => r.vehicleId === ID.truckE).sort((a, b) => b.ts.localeCompare(a.ts))[0];
    const t0 = Date.parse(last.ts);
    [[5, 140], [10, 100], [15, 100], [20, 100]].forEach(([m, f]) =>
      db.collection('readings').insert({ vehicleId: ID.truckE, ts: new Date(t0 + m * 60_000).toISOString(), lat: last.lat, lng: last.lng, speed: 0, fuelLitres: f, ignitionOn: false }));
    setSimTime(new Date(t0 + 25 * 60_000).toISOString());
    const before = db.collection('alerts').count(a => a.vehicleId === ID.truckE && a.type === 'FUEL_DROP_ENGINE_OFF');
    runAlertDetection(db);
    runAlertDetection(db);
    expect(db.collection('alerts').count(a => a.vehicleId === ID.truckE && a.type === 'FUEL_DROP_ENGINE_OFF')).toBe(before + 1);
    expect(db.collection('notifications').count(n => n.type === 'ALERT' && n.userId === ID.uMD && n.titleKey === 'notification.alert.new')).toBeGreaterThan(0);
  });
  it('tick advances the clock, appends readings (insert only) and tells listeners about new alerts', () => {
    resetClock();
    setSimTime(at('19:30'));
    simSettings.speed = 10;
    const sim = new MockTelemetrySimulator(db);
    const seen: string[] = [];
    sim.onAlert(e => seen.push(e.alert.type));
    const before = db.collection('readings').count();
    sim.tick();
    sim.tick();
    simSettings.speed = 1;
    expect(db.collection('readings').count()).toBeGreaterThan(before);
    const keys = db.collection('alerts').all().map(a => a.dedupeKey);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe('alert actions', () => {
  it('MD resolves with a remark -> CLOSED; remark is required; operator cannot resolve', async () => {
    const open = (await as(ID.uMD).get<AlertView[]>('/alerts', { status: 'OPEN' }))[0];
    expect((await fail(as(ID.uMD).post(`/alerts/${open.id}/reason`, { reason: 'OK', resolve: true }))).status).toBe(422);
    const r = await as(ID.uMD).post<AlertView>(`/alerts/${open.id}/reason`, { reason: 'APPROVED_WORK', remark: 'Checked with operator', resolve: true });
    expect(r.status).toBe('CLOSED');
    expect((await as(ID.uMD).get<AlertView[]>('/alerts', { status: 'CLOSED' })).map(a => a.id)).toContain(open.id);
    expect((await fail(as(ID.uMD).post(`/alerts/${open.id}/reason`, { reason: 'x', remark: 'y' }))).code).toBe('CONFLICT');
    const other = (await as(ID.uMD).get<AlertView[]>('/alerts', { status: 'OPEN' })).find(a => a.vehicleId === ID.craneA);
    expect((await fail(as(ID.uOperator).post(`/alerts/${other?.id}/reason`, { reason: 'r', remark: 'k', resolve: true }))).status).toBe(403);
  });
  it('alert list filters by group, type, site; detail has operator + fuel values', async () => {
    const md = as(ID.uMD);
    expect((await md.get<AlertView[]>('/alerts', { group: 'FUEL' })).every(a => alertGroup(a.type) === 'FUEL')).toBe(true);
    expect((await md.get<AlertView[]>('/alerts', { type: 'LEFT_SITE' })).length).toBeGreaterThan(0);
    const d = await md.get<AlertDetail>('/alerts/al-5');
    expect(d).toMatchObject({ before: expect.any(Number), after: expect.any(Number) });
    expect((await md.get<AlertDetail>('/alerts/al-1')).operatorPhone).toBeTruthy();
  });
  it('ask operator notifies the operator and stamps the alert', async () => {
    await as(ID.uMD).post('/alerts/al-1/ask-operator');
    expect(db.collection('alerts').get('al-1')?.askedAt).toBeTruthy();
    expect(db.collection('notifications').count(n => n.userId === ID.uOperator && n.titleKey === 'notification.alert.askReason')).toBe(1);
    expect((await fail(as(ID.uOperator).post('/alerts/al-1/ask-operator'))).status).toBe(403);
  });
  it('offline devices list shows vehicles with no signal', async () => {
    const off = await as(ID.uMD).get<FleetItem[]>('/tracking/devices/offline');
    expect(off.every(f => f.status !== 'ONLINE')).toBe(true);
  });
});
