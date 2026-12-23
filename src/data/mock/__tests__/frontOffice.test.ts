import { MockDatabase } from '../db';
import { seedDatabase, ID } from '../seed';
import { allRoutes } from '../handlers';
import { errors } from '@/core/api/errors';
import { istDate } from '@/core/utils/date';

/** Runs a route handler directly as the given user. */
async function call(db: MockDatabase, userId: string, method: string, path: string, body: Record<string, unknown> = {}, query: Record<string, string> = {}, params: Record<string, string> = {}) {
  const me = db.collection('users').get(userId)!;
  const route = allRoutes.find(r => r.method === method && r.path === path)!;
  if (route.permissions?.length && !route.permissions.some(p => me.permissions.includes(p))) {
    throw errors.forbidden();
  }
  return route.handler({ db, me: () => me, params, query, body } as never);
}

describe('front office', () => {
  let db: MockDatabase;
  beforeEach(async () => {
    db = new MockDatabase();
    await db.init(seedDatabase);
  });
  const emp = (u: string) => `emp-${u}`;

  const mark = (u: string, status: string) => call(db, ID.uFront, 'POST', '/frontoffice/attendance/bulk', { marks: [{ employeeId: emp(u), status }] });
  const roster = () => call(db, ID.uFront, 'GET', '/frontoffice/staff') as Promise<{ summary: Record<string, number>; rows: { employeeId: string; role: string; state: string }[]; onLeave: { employeeId: string; days: number }[] }>;

  it('lists operator / driver / employee with a summary', async () => {
    const r = await roster();
    expect(r.rows.map(x => x.role).sort()).toEqual(['DRIVER', 'EMPLOYEE', 'OPERATOR']);
    expect(r.summary).toEqual({ total: 3, present: 0, absent: 0, notMarked: 3, onLeave: 0 });
  });

  it('marks present / absent directly; marking again the same day replaces it', async () => {
    await mark(ID.uDriver, 'PRESENT');
    await mark(ID.uDriver, 'ABSENT');
    const r = await roster();
    expect(r.rows.find(x => x.employeeId === emp(ID.uDriver))?.state).toBe('ABSENT');
    expect(db.collection('attendance').where(a => a.employeeId === emp(ID.uDriver) && a.date === istDate())).toHaveLength(1);
    await expect(mark(ID.uDriver, 'LATE')).rejects.toBeTruthy();
  });

  it('bulk saves many choices at once; empty list is rejected', async () => {
    const out = (await call(db, ID.uFront, 'POST', '/frontoffice/attendance/bulk', { marks: [{ employeeId: emp(ID.uOperator), status: 'PRESENT' }, { employeeId: emp(ID.uDriver), status: 'ABSENT' }, { employeeId: emp(ID.uEmployee), status: 'PRESENT' }] })) as { updated: number };
    expect(out.updated).toBe(3);
    expect((await roster()).summary).toMatchObject({ present: 2, absent: 1, notMarked: 0 });
    await expect(call(db, ID.uFront, 'POST', '/frontoffice/attendance/bulk', { marks: [] })).rejects.toBeTruthy();
  });

  it('long leave hides the person from the list; rejoin brings them back unmarked', async () => {
    await mark(ID.uEmployee, 'PRESENT');
    await call(db, ID.uFront, 'POST', '/frontoffice/leave/start', { employeeId: emp(ID.uEmployee), reason: 'Surgery' });
    let r = await roster();
    expect(r.rows.map(x => x.employeeId)).not.toContain(emp(ID.uEmployee));
    expect(r.onLeave.map(x => x.employeeId)).toEqual([emp(ID.uEmployee)]);
    expect(r.summary).toMatchObject({ total: 2, onLeave: 1 });
    expect(db.collection('attendance').where(a => a.employeeId === emp(ID.uEmployee) && a.date === istDate())).toHaveLength(0);
    await expect(mark(ID.uEmployee, 'PRESENT')).rejects.toMatchObject({ messageKey: 'error.onLeave' });
    await expect(call(db, ID.uFront, 'POST', '/frontoffice/leave/start', { employeeId: emp(ID.uEmployee) })).rejects.toMatchObject({ messageKey: 'error.alreadyOnLeave' });

    await call(db, ID.uFront, 'POST', '/frontoffice/leave/rejoin', { employeeId: emp(ID.uEmployee) });
    r = await roster();
    expect(r.rows.find(x => x.employeeId === emp(ID.uEmployee))?.state).toBe('NOT_MARKED');
    expect(r.onLeave).toHaveLength(0);
    await expect(call(db, ID.uFront, 'POST', '/frontoffice/leave/rejoin', { employeeId: emp(ID.uEmployee) })).rejects.toMatchObject({ messageKey: 'error.notOnLeave' });
    expect(db.collection('notifications').where(n => n.userId === ID.uEmployee && n.type === 'ATTENDANCE_MARKED').length).toBe(3);
  });

  it('month view counts present, absent and leave days', async () => {
    const month = (u: string) => call(db, ID.uFront, 'GET', '/frontoffice/staff/:employeeId/attendance', {}, {}, { employeeId: emp(u) }) as Promise<{ presentDays: number; absentDays: number; leaveDays: number; onLeaveNow: boolean; rows: { date: string; status: string }[] }>;
    const before = await month(ID.uEmployee);
    expect(before.presentDays).toBeGreaterThan(0);
    expect(before.rows.every(r => r.date.startsWith(istDate().slice(0, 7)))).toBe(true);
    await call(db, ID.uFront, 'POST', '/frontoffice/leave/start', { employeeId: emp(ID.uEmployee) });
    const during = await month(ID.uEmployee);
    expect(during.onLeaveNow).toBe(true);
    expect(during.rows[0]).toMatchObject({ date: istDate(), status: 'LEAVE' });
    expect(during.leaveDays).toBe(1);
  });

  it('only configured staff roles can be marked; operators cannot mark', async () => {
    await expect(call(db, ID.uFront, 'POST', '/frontoffice/attendance/bulk', { marks: [{ employeeId: emp(ID.uAcc), status: 'PRESENT' }] })).rejects.toBeTruthy();
    await expect(call(db, ID.uOperator, 'POST', '/frontoffice/attendance/bulk', { marks: [{ employeeId: emp(ID.uDriver), status: 'PRESENT' }] })).rejects.toBeTruthy();
    await expect(call(db, ID.uOperator, 'GET', '/frontoffice/staff')).rejects.toBeTruthy();
  });

  it('proxy expense is stored for the employee with enteredBy and notifies them', async () => {
    const e = (await call(db, ID.uFront, 'POST', '/frontoffice/expenses', {
      employeeId: emp(ID.uOperator), date: new Date().toISOString(), category: 'FOOD', amount: 15000, billPhoto: { uri: 'file://b.jpg', capturedAt: new Date().toISOString() },
    })) as { employeeId: string; enteredBy: string; status: string };
    expect(e).toMatchObject({ employeeId: emp(ID.uOperator), enteredBy: ID.uFront, status: 'SUBMITTED' });
    expect(db.collection('notifications').where(n => n.userId === ID.uOperator && n.type === 'EXPENSE_ENTERED')).toHaveLength(1);
    const mine = (await call(db, ID.uFront, 'GET', '/frontoffice/expenses')) as unknown[];
    expect(mine).toHaveLength(1);
    await expect(call(db, ID.uFront, 'POST', '/frontoffice/expenses', { employeeId: emp(ID.uSite), date: new Date().toISOString(), category: 'FOOD', amount: 100 })).rejects.toBeTruthy();
  });
});

describe('front office vehicle work history (work data only)', () => {
  let db: MockDatabase;
  beforeEach(async () => {
    db = new MockDatabase();
    await db.init(seedDatabase);
  });
  const get = (path: string, params: Record<string, string>, query: Record<string, string> = {}) => {
    const me = db.collection('users').get(ID.uFront)!;
    const route = allRoutes.find(r => r.method === 'GET' && r.path === path)!;
    expect(route.permissions?.some(p => me.permissions.includes(p))).toBe(true);
    return route.handler({ db, me: () => me, params, query, body: {} } as never) as Promise<unknown> | unknown;
  };

  it('can search vehicles and read overview + sites; no money, docs or service data', async () => {
    const list = (await get('/vehicles', {})) as { id: string; purchasePrice?: number }[];
    expect(list.length).toBeGreaterThan(0);
    expect(list.every(v => v.purchasePrice === undefined)).toBe(true);
    const o = (await get('/vehicles/:id/history', { id: list[0].id }, { tab: 'overview' })) as { kpis: Record<string, unknown>; expiring: unknown[]; nextService: unknown };
    expect(o.kpis).toHaveProperty('daysWorked');
    expect(o.kpis).not.toHaveProperty('profit');
    expect(o.expiring).toEqual([]);
    expect(o.nextService).toBeNull();
    const sites = (await get('/vehicles/:id/history', { id: list[0].id }, { tab: 'sites' })) as { rows: Record<string, unknown>[] };
    sites.rows.forEach(r => expect(r).not.toHaveProperty('billed'));
    const head = (await get('/vehicles/:id/history', { id: list[0].id })) as { service: unknown[]; documents: unknown[]; finance?: unknown };
    expect(head.service).toEqual([]);
    expect(head.finance).toBeUndefined();
  });

  it('service / expenses / tracking tabs are forbidden', async () => {
    const id = db.collection('vehicles').all()[0].id;
    for (const tab of ['service', 'expenses', 'tracking']) {
      await expect(Promise.resolve().then(() => get('/vehicles/:id/history', { id }, { tab }))).rejects.toMatchObject({ code: 'FORBIDDEN' });
    }
  });
});

describe('front office proxy expense list by month', () => {
  it('?month returns what this user entered in that month', async () => {
    const db = new MockDatabase();
    await db.init(seedDatabase);
    await call(db, ID.uFront, 'POST', '/frontoffice/expenses', {
      employeeId: `emp-${ID.uDriver}`, date: new Date().toISOString(), category: 'FOOD', amount: 5000, billPhoto: { uri: 'file://b.jpg', capturedAt: new Date().toISOString() },
    });
    const list = (await call(db, ID.uFront, 'GET', '/frontoffice/expenses', {}, { month: istDate().slice(0, 7) })) as { employeeName: string }[];
    expect(list).toHaveLength(1);
    expect(list[0].employeeName).toBeTruthy();
    expect(await call(db, ID.uFront, 'GET', '/frontoffice/expenses', {}, { month: '2020-01' })).toEqual([]);
  });
});

describe('front office report by day', () => {
  it('?date shows the saved marks of that day; a future date falls back to today', async () => {
    const db = new MockDatabase();
    await db.init(seedDatabase);
    const day = (d: string) => call(db, ID.uFront, 'GET', '/frontoffice/staff', {}, { date: d }) as Promise<{ date: string; summary: Record<string, number> }>;
    const past = await day(new Date(Date.now() - 86_400_000).toISOString().slice(0, 10));
    expect(past.summary.present).toBe(3);
    expect((await day('2999-01-01')).date).toBe(istDate());
  });
});

describe('front office own expense + per-employee list', () => {
  it('own expense is saved for Meena herself; ?employeeId filters the staff list', async () => {
    const db = new MockDatabase();
    await db.init(seedDatabase);
    const bill = { uri: 'file://b.jpg', capturedAt: new Date().toISOString() };
    const base = { date: new Date().toISOString(), category: 'FOOD', amount: 5000, billPhoto: bill };
    await call(db, ID.uFront, 'POST', '/expenses', base);
    await call(db, ID.uFront, 'POST', '/frontoffice/expenses', { employeeId: `emp-${ID.uDriver}`, ...base });
    await call(db, ID.uFront, 'POST', '/frontoffice/expenses', { employeeId: `emp-${ID.uOperator}`, ...base });
    const month = istDate().slice(0, 7);
    expect(await call(db, ID.uFront, 'GET', '/me/expenses', {}, { month })).toHaveLength(1);
    expect(await call(db, ID.uFront, 'GET', '/frontoffice/expenses', {}, { month })).toHaveLength(2);
    const one = (await call(db, ID.uFront, 'GET', '/frontoffice/expenses', {}, { month, employeeId: `emp-${ID.uDriver}` })) as { employeeId: string }[];
    expect(one).toHaveLength(1);
    expect(one[0].employeeId).toBe(`emp-${ID.uDriver}`);
  });
});

describe('front office add employee', () => {
  it('new person appears in the roster; bad / duplicate phone is rejected', async () => {
    const db = new MockDatabase();
    await db.init(seedDatabase);
    const add = (b: Record<string, unknown>) => call(db, ID.uFront, 'POST', '/frontoffice/employees', b);
    await add({ name: 'Ganesh', phone: '9111111111', role: 'DRIVER' });
    const day = (await call(db, ID.uFront, 'GET', '/frontoffice/staff')) as { rows: { name: string; role: string }[] };
    expect(day.rows.find(r => r.name === 'Ganesh')?.role).toBe('DRIVER');
    await expect(add({ name: 'X', phone: '9111111111', role: 'DRIVER' })).rejects.toMatchObject({ code: 'CONFLICT' });
    await expect(add({ name: 'X', phone: '123', role: 'DRIVER' })).rejects.toMatchObject({ code: 'VALIDATION' });
    await expect(add({ name: 'X', phone: '9222222222', role: 'MD' })).rejects.toMatchObject({ code: 'VALIDATION' });
    await expect(call(db, ID.uDriver, 'POST', '/frontoffice/employees', { name: 'Y', phone: '9333333333', role: 'DRIVER' })).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });
});

describe('front office in-hand money flow', () => {
  it('50k -> pay staff 5k = 45k -> receive 10k = 55k -> own spend lowers it', async () => {
    const db = new MockDatabase();
    await db.init(seedDatabase);
    const bal = async () => ((await call(db, ID.uFront, 'GET', '/me/expense-balance', {}, { month: istDate().slice(0, 7) })) as { balance: number; staffGiven: number }).balance;
    const bill = { uri: 'file://b.jpg', capturedAt: new Date().toISOString() };
    const base = { date: new Date().toISOString(), category: 'FOOD', billPhoto: bill };
    expect(await bal()).toBe(5_000_000);
    await call(db, ID.uFront, 'POST', '/frontoffice/expenses', { employeeId: `emp-${ID.uDriver}`, amount: 500_000, ...base });
    expect(await bal()).toBe(4_500_000);
    const givers = (await call(db, ID.uFront, 'GET', '/me/advance-givers')) as { id: string }[];
    await call(db, ID.uFront, 'POST', '/me/advances', { amount: 1_000_000, givenBy: givers[0].id });
    expect(await bal()).toBe(5_500_000);
    await call(db, ID.uFront, 'POST', '/expenses', { amount: 100_000, ...base });
    expect(await bal()).toBe(5_400_000);
    await expect(call(db, ID.uFront, 'POST', '/me/advances', { amount: 0, givenBy: givers[0].id })).rejects.toMatchObject({ code: 'VALIDATION' });
    await expect(call(db, ID.uDriver, 'POST', '/me/advances', { amount: 100, givenBy: givers[0].id })).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it('records crane lifts in tons and totals them on the vehicle tab', async () => {
    const db = new MockDatabase();
    await db.init(seedDatabase);
    const p = { id: ID.craneA };
    const tab = () => call(db, ID.uFront, 'GET', '/vehicles/:id/history', {}, { tab: 'lifts' }, p) as Promise<{ totalTons: number; totalLifts: number; rows: unknown[] }>;
    const before = await tab();
    await call(db, ID.uFront, 'POST', '/vehicles/:id/lifts', { date: istDate(), load: 'Steel beams', tons: 12.5, lifts: 3 }, {}, p);
    const after = await tab();
    expect(after.rows.length).toBe(before.rows.length + 1);
    expect(Math.round((after.totalTons - before.totalTons) * 100)).toBe(1250);
    await expect(call(db, ID.uFront, 'POST', '/vehicles/:id/lifts', { date: istDate(), load: 'x', tons: 0 }, {}, p)).rejects.toMatchObject({ code: 'VALIDATION' });
    await expect(call(db, ID.uDriver, 'POST', '/vehicles/:id/lifts', { date: istDate(), load: 'x', tons: 1 }, {}, p)).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it('work summary for the dashboard counts a new lift today', async () => {
    const db = new MockDatabase();
    await db.init(seedDatabase);
    const get = () => call(db, ID.uFront, 'GET', '/frontoffice/work-summary') as Promise<{ today: { tons: number }; week: { tons: number }; fleet: { total: number }; board: unknown[] }>;
    const a = await get();
    await call(db, ID.uFront, 'POST', '/vehicles/:id/lifts', { date: istDate(), load: 'Pipes', tons: 7 }, {}, { id: ID.craneA });
    const b = await get();
    expect(Math.round((b.today.tons - a.today.tons) * 100)).toBe(700);
    expect(b.week.tons).toBeGreaterThanOrEqual(b.today.tons);
    expect(b.fleet.total).toBeGreaterThan(0);
    expect(b.board.length).toBeLessThanOrEqual(4);
  });

  it('assigns work: options flag busy vehicles, creates a job, blocks duplicates, can cancel', async () => {
    const db = new MockDatabase();
    await db.init(seedDatabase);
    const date = istDate();
    const opts = (await call(db, ID.uFront, 'GET', '/frontoffice/assign-options', {}, { date })) as { customers: unknown[]; sites: { id: string }[]; vehicles: { id: string; busy: boolean }[]; people: { employeeId: string; role: string }[] };
    expect(opts.customers.length).toBeGreaterThan(0);
    expect(opts.people.every(p => p.role === 'OPERATOR' || p.role === 'DRIVER')).toBe(true);
    expect(opts.vehicles.find(v => v.id === ID.craneA)?.busy).toBe(true); // seeded job today
    const free = opts.vehicles.find(v => !v.busy && v.id === ID.jcbF)!;
    const input = { date, siteId: opts.sites[0].id, vehicleId: free.id, employeeId: opts.people[0].employeeId, startTime: '09:00', endTime: '17:00' };
    const job = (await call(db, ID.uFront, 'POST', '/frontoffice/assignments', input)) as { id: string; status: string };
    expect(job.status).toBe('ASSIGNED');
    expect(db.collection('vehicles').get(free.id)?.currentAssignment?.siteId).toBe(input.siteId);
    await expect(call(db, ID.uFront, 'POST', '/frontoffice/assignments', input)).rejects.toMatchObject({ code: 'CONFLICT' });
    await expect(call(db, ID.uFront, 'POST', '/frontoffice/assignments', { ...input, vehicleId: ID.truckE, endTime: '08:00' })).rejects.toMatchObject({ code: 'VALIDATION' });
    await expect(call(db, ID.uDriver, 'POST', '/frontoffice/assignments', input)).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await call(db, ID.uFront, 'DELETE', '/frontoffice/assignments/:id', {}, {}, { id: job.id });
    expect(db.collection('assignments').get(job.id)).toBeUndefined();
  });

  it('edits a planned job (time, person) without clashing with itself; started jobs are locked', async () => {
    const db = new MockDatabase();
    await db.init(seedDatabase);
    const id = 'wa-today-operator';
    const a = db.collection('assignments').get(id)!;
    const body = { date: istDate(), siteId: a.siteId, vehicleId: a.vehicleId, employeeId: a.employeeId, startTime: '10:00', endTime: '15:00' };
    const r = (await call(db, ID.uFront, 'PUT', '/frontoffice/assignments/:id', body, {}, { id })) as { id: string };
    expect(r.id).toBe(id);
    expect(db.collection('assignments').get(id)?.allocatedStart).toContain('04:30'); // 10:00 IST
    const other = db.collection('assignments').get('wa-today-driver')!;
    await expect(call(db, ID.uFront, 'PUT', '/frontoffice/assignments/:id', { ...body, vehicleId: other.vehicleId }, {}, { id })).rejects.toMatchObject({ code: 'CONFLICT' });
    db.collection('assignments').update(id, { status: 'STARTED' });
    await expect(call(db, ID.uFront, 'PUT', '/frontoffice/assignments/:id', body, {}, { id })).rejects.toMatchObject({ code: 'CONFLICT' });
  });
});
