import { MockDatabase } from '../db';
import { calcActualHours, calcOvertimeHours } from '@/domain/rules';
import { Bill, GadarErection, WorkAssignment, WorkLog, WorkOrder } from '@/domain/models';
import { ID } from './ids';
import { at, day, on, photo, rs, siteLoc } from './helpers';

interface Plan { veh: string; emp: string; site: string; cust: string; rate: number; no: number }
const plans: Plan[] = [
  { veh: ID.craneA, emp: `emp-${ID.uOperator}`, site: ID.site1, cust: ID.custA, rate: 300_000, no: 1 },
  { veh: ID.craneD, emp: `emp-${ID.uOperator}`, site: ID.site2, cust: ID.custB, rate: 260_000, no: 2 },
  { veh: ID.truckB, emp: `emp-${ID.uDriver}`, site: ID.site2, cust: ID.custB, rate: 90_000, no: 3 },
  { veh: ID.jcbC, emp: `emp-${ID.uOperator}`, site: ID.site1, cust: ID.custA, rate: 180_000, no: 4 },
  { veh: ID.poclainG, emp: `emp-${ID.uOperator}`, site: ID.site2, cust: ID.custB, rate: 220_000, no: 5 },
  { veh: ID.poclainH, emp: `emp-${ID.uOperator}`, site: ID.site1, cust: ID.custA, rate: 210_000, no: 6 },
];

/** Work orders, 3 months (Sep–Nov 2026) of assignments + work logs, today's assignments, Gadar erections. */
export function seedWork(db: MockDatabase): void {
  const orders: WorkOrder[] = plans.map(p => ({
    id: `wo-${p.no}`, number: `WO/2026/${String(p.no).padStart(4, '0')}`, customerId: p.cust, siteId: p.site, vehicleId: p.veh,
    rateType: 'MONTHLY', rate: rs(p.rate), gstPercent: 18, periodFrom: on(2026, 9, 1), periodTo: on(2027, 3, 31),
    sundayPolicy: p.no % 2 ? 'COMPLIMENTARY' : 'CHARGED', version: 1, terms: 'Fuel by customer. 8 hours per day. Overtime as per rate card.',
  }));
  db.collection('workOrders').insertMany(orders);

  const assignments: WorkAssignment[] = [];
  const logs: WorkLog[] = [];
  const otDays = new Set([5, 9, 13, 19, 25]); // Nov: 5 days x 2 h = 10 h OT for Crane A (doc example)
  let seq = 0;

  const addDay = (p: Plan, y: number, m: number, d: number) => {
    const dt = new Date(y, m - 1, d);
    if (dt.getDay() === 0) {
      return;
    }
    const ot = p.veh === ID.craneA && m === 11 && otDays.has(d) ? 2 : 0;
    const id = `wa-${p.no}-${y}${m}${d}`;
    const start = on(y, m, d, '09:00');
    assignments.push({ id, workOrderId: `wo-${p.no}`, employeeId: p.emp, vehicleId: p.veh, siteId: p.site, date: on(y, m, d, '00:00'), allocatedStart: start, allocatedEnd: on(y, m, d, '17:00'), status: 'COMPLETED' });
    const end = on(y, m, d, ot ? '19:00' : '17:00');
    const actual = calcActualHours(start, end);
    const c = siteLoc(p.site);
    logs.push({
      id: `wl-${++seq}`, assignmentId: id, employeeId: p.emp, vehicleId: p.veh, siteId: p.site,
      startPhoto: photo(`start-${id}`, c.lat, c.lng, start), startTime: start, startLocation: c,
      endPhoto: photo(`end-${id}`, c.lat, c.lng, end), endTime: end, endLocation: c,
      actualHours: actual, overtimeHours: calcOvertimeHours(actual, 8), remark: ot ? 'Customer asked to continue' : undefined,
    });
  };
  for (const p of plans.slice(0, 3)) {
    for (let m = p.no === 1 ? 9 : 11; m <= 11; m++) {
      for (let d = 1; d <= 30; d++) {
        addDay(p, 2026, m, d);
      }
    }
  }

  // Today's assignments (not started yet).
  const today = (p: Plan, id: string, s: string, e: string): WorkAssignment => ({
    id, workOrderId: `wo-${p.no}`, employeeId: p.emp, vehicleId: p.veh, siteId: p.site, date: day(0), allocatedStart: at(s), allocatedEnd: at(e), status: 'ASSIGNED',
  });
  assignments.push(today(plans[0], 'wa-today-operator', '09:00', '17:00'), today(plans[2], 'wa-today-driver', '08:00', '18:00'));
  db.collection('assignments').insertMany(assignments);
  db.collection('workLogs').insertMany(logs);

  db.collection('gadars').insertMany([
    { id: 'gad-1', code: 'GAD-001', siteId: ID.site1, currentSiteName: 'Project site 1 – Oragadam', tons: 12 },
    { id: 'gad-2', code: 'GAD-002', siteId: ID.site1, currentSiteName: 'Project site 1 – Oragadam', tons: 14 },
    { id: 'gad-3', code: 'GAD-003', siteId: ID.site2, currentSiteName: 'Project site 2 – Irungattukottai', tons: 10 },
    { id: 'gad-4', code: 'GAD-004', siteId: ID.site2, currentSiteName: 'Project site 2 – Irungattukottai', tons: 11 },
    { id: 'gad-5', code: 'GAD-005', currentSiteName: 'Main store yard', tons: 9 },
    { id: 'gad-6', code: 'GAD-006', siteId: ID.site3, currentSiteName: 'Project site 3 – Chennai Port', tons: 13 },
    ...[7, 8, 9, 10].map(n => ({ id: `gad-${n}`, code: `GAD-${String(n).padStart(3, '0')}`, siteId: ID.site1, currentSiteName: 'Project site 1 – Oragadam', tons: 12 })),
    ...[11, 12, 13].map(n => ({ id: `gad-${n}`, code: `GAD-${String(n).padStart(3, '0')}`, siteId: ID.site2, currentSiteName: 'Project site 2 – Irungattukottai', tons: 11 })),
  ]);
  const er: GadarErection[] = [
    { id: 'ger-1', serial: 1, date: day(-30), siteId: ID.site1, vehicleId: ID.craneA, gadarCount: 4, totalDays: 3, totalTons: 48, enteredBy: ID.uSite },
    { id: 'ger-2', serial: 2, date: day(-24), siteId: ID.site1, vehicleId: ID.craneA, gadarCount: 3, totalDays: 2, totalTons: 36, enteredBy: ID.uSite },
    { id: 'ger-3', serial: 3, date: day(-18), siteId: ID.site2, vehicleId: ID.craneD, gadarCount: 5, totalDays: 4, totalTons: 52, enteredBy: ID.uSite },
    { id: 'ger-4', serial: 4, date: day(-12), siteId: ID.site2, vehicleId: ID.craneD, gadarCount: 2, totalDays: 1, totalTons: 20, enteredBy: ID.uSite },
    { id: 'ger-5', serial: 5, date: day(-6), siteId: ID.site1, vehicleId: ID.craneA, gadarCount: 6, totalDays: 5, totalTons: 70, enteredBy: ID.uSite },
    { id: 'ger-6', serial: 6, date: day(-2), siteId: ID.site1, vehicleId: ID.craneA, gadarCount: 2, totalDays: 1, totalTons: 24, enteredBy: ID.uSite },
  ];
  db.collection('gadarErections').insertMany(er);
  db.setSequence('GE', new Date().getFullYear(), 6);
}
export type { Bill };
