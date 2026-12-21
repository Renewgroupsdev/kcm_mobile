import dayjs from 'dayjs';
import { isInsidePolygon } from '@/core/services/location/geo';
import { diffHours, istDate } from '@/core/utils/date';
import { Vehicle, TrackingReading, EngineSpan } from '@/domain/models';
import { FleetItem } from '@/domain/models/views';
import { engineHours, fuelBillCheck, fuelUsed, litresPerHour, mapStatus } from '@/domain/rules';
import { MockDatabase } from '../db';
import { simNow } from '../telemetry/clock';
import { todaysReadings } from '../telemetry/simulator';

/** Engine on/off spans from ignition transitions in readings. */
export function spansFrom(rs: TrackingReading[]): EngineSpan[] {
  const out: EngineSpan[] = [];
  let on: string | null = null;
  rs.forEach(r => {
    if (r.ignitionOn && !on) {
      on = r.ts;
    } else if (!r.ignitionOn && on) {
      out.push({ on, off: r.ts });
      on = null;
    }
  });
  if (on && rs.length) {
    out.push({ on, off: rs[rs.length - 1].ts });
  }
  return out;
}

/** Live snapshot for a vehicle: latest reading, today's engine hours, fuel, site, operator, bill check. Readings are never changed. */
export function liveOf(db: MockDatabase, v: Vehicle, now: string = simNow()): FleetItem {
  const todays = todaysReadings(db, v.id, now);
  const noSignalMin = db.collection('config').get('app')?.tracking.noSignalMinutes ?? 30;
  const toleranceL = db.collection('config').get('app')?.fuel.billToleranceLitres ?? 2;
  const last = todays[todays.length - 1];
  const spans = spansFrom(todays);
  const hours = engineHours(spans);
  const fuelNow = last?.fuelLitres ?? 0;
  const first = todays[0]?.fuelLitres ?? fuelNow;
  let filled = 0;
  todays.forEach((r, i) => {
    const d = i ? r.fuelLitres - todays[i - 1].fuelLitres : 0;
    if (d > 5) {
      filled += d;
    }
  });
  filled = Math.round(filled * 10) / 10;
  const used = fuelUsed(first, filled, fuelNow);
  const gap = last ? dayjs(now).diff(dayjs(last.ts), 'minute') : null;
  const status = !last ? 'NO_DEVICE' as const : gap !== null && gap > noSignalMin ? 'NO_SIGNAL' as const : 'ONLINE' as const;

  const siteId = v.currentAssignment?.siteId;
  const site = db.collection('sites').get(siteId ?? '');
  const customer = db.collection('customers').get(v.currentAssignment?.customerId ?? '');
  const operator = db.collection('users').get(v.currentAssignment?.operatorId ?? '');
  const today = istDate(now);
  const asg = db.collection('assignments').where(a => a.vehicleId === v.id && istDate(a.allocatedStart) === today)[0];
  const allocatedHours = asg ? diffHours(asg.allocatedStart, asg.allocatedEnd) : 8;
  const arrival = site ? todays.find(r => isInsidePolygon(r, site.boundary)) : undefined;
  const bills = db.collection('dieselBills').where(b => b.vehicleId === v.id && istDate(b.date) === today);
  const billLitres = bills.reduce((s, b) => s + b.litres, 0);
  const hasOpenAlert = db.collection('alerts').count(a => a.vehicleId === v.id && a.status === 'OPEN' && a.type !== 'FUEL_BILL_DIFF' && istDate(a.at) === today) > 0; // bill check is not a live condition
  const speed = last?.speed ?? 0;
  const lastEngineOff = last && !last.ignitionOn && spans.length ? spans[spans.length - 1].off : null;

  return {
    vehicleId: v.id, name: v.name, regNo: v.regNo, type: v.type, tankCapacityL: v.tankCapacityL,
    lat: last?.lat ?? null, lng: last?.lng ?? null, lastReadingAt: last?.ts ?? null, engineOn: last?.ignitionOn ?? false, speed, status,
    engineHoursToday: hours, engineSpans: spans, fuelLevel: fuelNow, fuelPercent: v.tankCapacityL ? Math.round((fuelNow / v.tankCapacityL) * 100) : 0,
    fuelFilledToday: filled, fuelUsedToday: used, litresPerHour: litresPerHour(used, hours),
    fuelStartToday: first, siteId, siteName: site?.name, customerName: customer?.name, operatorName: operator?.name, operatorPhone: operator?.phone,
    hasOpenAlert, mapStatus: mapStatus({ status, speed, hasOpenAlert }), arrivalAt: arrival?.ts, insideSite: site && last ? isInsidePolygon(last, site.boundary) : undefined,
    allocatedHours, extraHours: Math.max(0, Math.round((hours - allocatedHours) * 10) / 10), lastEngineOff,
    billCheck: bills.length ? fuelBillCheck(billLitres, filled, toleranceL) : undefined,
  };
}
