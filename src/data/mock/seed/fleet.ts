import { MockDatabase } from '../db';
import { EmiInstallment, Loan, ServiceRecord, Vehicle, VehicleDocType, VehicleDocument } from '@/domain/models';
import { ID } from './ids';
import { at, day, rs } from './helpers';

type V = Omit<Vehicle, 'devices' | 'currentAssignment'> & { dev?: boolean; assign?: { site: string; cust: string; op?: string; since: number } };

const list: V[] = [
  { id: ID.craneA, name: 'Crane A', regNo: 'TN 07 AB 1234', chassisNo: 'CH-CRN-0001', type: 'CRANE', isRegistered: true, purchasePrice: rs(60_000_000), tankCapacityL: 200, status: 'WORKING', dev: true, assign: { site: ID.site1, cust: ID.custA, op: ID.uOperator, since: -60 } },
  { id: ID.craneD, name: 'Crane D', regNo: 'TN 07 AC 2201', chassisNo: 'CH-CRN-0002', type: 'CRANE', isRegistered: true, purchasePrice: rs(45_000_000), tankCapacityL: 180, status: 'WORKING', dev: true, assign: { site: ID.site2, cust: ID.custB, since: -45 } },
  { id: ID.truckB, name: 'Truck B', regNo: 'TN 21 BX 4521', chassisNo: 'CH-TRK-0003', type: 'TRUCK', isRegistered: true, purchasePrice: rs(3_200_000), tankCapacityL: 300, status: 'WORKING', dev: true, assign: { site: ID.site2, cust: ID.custB, op: ID.uDriver, since: -40 } },
  { id: ID.truckE, name: 'Truck E', regNo: 'TN 21 BY 7788', chassisNo: 'CH-TRK-0004', type: 'TRUCK', isRegistered: true, purchasePrice: rs(2_900_000), tankCapacityL: 280, status: 'IDLE', dev: true },
  { id: ID.jcbC, name: 'JCB C', regNo: 'TN 07 CD 5566', chassisNo: 'CH-JCB-0005', type: 'JCB', isRegistered: true, purchasePrice: rs(2_500_000), tankCapacityL: 120, status: 'WORKING', dev: true, assign: { site: ID.site1, cust: ID.custA, since: -30 } },
  { id: ID.jcbF, name: 'JCB F', regNo: 'TN 07 CE 6677', chassisNo: 'CH-JCB-0006', type: 'JCB', isRegistered: true, purchasePrice: rs(2_300_000), tankCapacityL: 120, status: 'IDLE', dev: true },
  { id: ID.poclainG, name: 'Poclain G', regNo: 'TN 07 PG 8801', chassisNo: 'CH-POC-0007', type: 'POCLAIN', isRegistered: true, purchasePrice: rs(6_000_000), tankCapacityL: 250, status: 'WORKING', dev: true, assign: { site: ID.site2, cust: ID.custB, since: -25 } },
  { id: ID.poclainH, name: 'Poclain H', regNo: 'TN 07 PH 8802', chassisNo: 'CH-POC-0008', type: 'POCLAIN', isRegistered: true, purchasePrice: rs(5_500_000), tankCapacityL: 250, status: 'WORKING', dev: true, assign: { site: ID.site1, cust: ID.custA, since: -20 } },
  { id: ID.truckX1, name: 'Truck X1 (unregistered)', chassisNo: 'CH-TRK-0009', type: 'TRUCK', isRegistered: false, purchasePrice: rs(1_800_000), tankCapacityL: 200, status: 'IDLE' },
  { id: ID.truckX2, name: 'Truck X2 (unregistered)', chassisNo: 'CH-TRK-0010', type: 'TRUCK', isRegistered: false, purchasePrice: rs(1_750_000), tankCapacityL: 200, status: 'IDLE' },
  { id: ID.repairV, name: 'Tipper R', regNo: 'TN 21 RR 3030', chassisNo: 'CH-TIP-0011', type: 'OTHER', isRegistered: true, purchasePrice: rs(2_100_000), tankCapacityL: 220, status: 'REPAIR' },
  { id: ID.soldV, name: 'Old Truck (sold)', regNo: 'TN 21 OL 1010', chassisNo: 'CH-TRK-0012', type: 'TRUCK', isRegistered: true, purchasePrice: rs(1_500_000), tankCapacityL: 200, status: 'SOLD' },
];

/** expiry offset (days from today) per vehicle+doc; default far future. */
const expiry: Record<string, number> = {
  [`${ID.craneA}:TAX`]: 3, [`${ID.jcbC}:INSURANCE`]: 10, [`${ID.truckB}:FITNESS`]: 40, [`${ID.truckE}:POLLUTION`]: -5,
  [`${ID.craneD}:TAX`]: 10, // issued 35 days ago -> inside 30..40 tax reminder window
};
const DOCS: VehicleDocType[] = ['TAX', 'INSURANCE', 'FITNESS', 'POLLUTION', 'THIRD_PARTY'];
const docAmount: Record<VehicleDocType, number> = { TAX: 18_000, INSURANCE: 85_000, FITNESS: 2_500, POLLUTION: 800, THIRD_PARTY: 22_000 };

function emiRows(loan: Loan, emiPaise: number, paidUntil: number, overdueIdx?: number): EmiInstallment[] {
  const out: EmiInstallment[] = [];
  let balance = loan.principal;
  for (let i = 0; i < loan.months; i++) {
    const interest = Math.round((balance * loan.ratePercent) / 1200);
    const principal = emiPaise - interest;
    balance -= principal;
    const due = at('00:00', (i - 6) * 30 + 5);
    const status = i === overdueIdx ? 'OVERDUE' : i < paidUntil ? 'PAID' : 'DUE';
    out.push({ id: `${loan.id}-emi-${i + 1}`, loanId: loan.id, vehicleId: loan.vehicleId, dueDate: due, amount: emiPaise, principal, interest, status });
  }
  return out;
}

/** Vehicles, documents, service history, loans + EMI schedules. */
export function seedFleet(db: MockDatabase): void {
  db.collection('vehicles').insertMany(
    list.map(({ dev, assign, ...v }) => ({
      ...v,
      devices: dev ? { gps: `GPS-${v.id.slice(-4)}`, fuel: `FUEL-${v.id.slice(-4)}`, ignition: `IGN-${v.id.slice(-4)}` } : {},
      currentAssignment: assign ? { customerId: assign.cust, siteId: assign.site, startDate: day(assign.since), operatorId: assign.op } : undefined,
    })),
  );

  const docs: VehicleDocument[] = [];
  list.filter(v => v.isRegistered).forEach(v =>
    DOCS.forEach(t => {
      const exp = expiry[`${v.id}:${t}`] ?? 120 + DOCS.indexOf(t) * 40;
      const period = t === 'TAX' ? 45 : 365;
      docs.push({
        id: `doc-${v.id}-${t}`, vehicleId: v.id, type: t, amount: rs(docAmount[t]),
        issueDate: at('00:00', exp - period), expiryDate: at('00:00', exp), fileUri: `mock://docs/${v.id}-${t}.pdf`,
      });
    }),
  );
  db.collection('vehicleDocs').insertMany(docs);

  const svc: ServiceRecord[] = [];
  list.filter(v => v.status !== 'SOLD' && v.isRegistered).forEach((v, i) => {
    svc.push({ id: `svc-${v.id}-1`, vehicleId: v.id, date: at('00:00', -75 - i * 3), description: 'Routine service – oil, filters, grease', amount: rs(18_000 + i * 1500), engineHours: 1200 + i * 90 });
    svc.push({ id: `svc-${v.id}-2`, vehicleId: v.id, date: at('00:00', -20 - i), description: 'Hydraulic hose + brake check', amount: rs(9500 + i * 800) });
  });
  db.collection('serviceRecords').insertMany(svc);

  const loans: Loan[] = [
    { id: 'loan-crane-a', vehicleId: ID.craneA, bank: 'HDFC Bank', principal: rs(40_000_000), ratePercent: 9.5, startDate: at('00:00', -180), months: 12 },
    { id: 'loan-jcb-c', vehicleId: ID.jcbC, bank: 'ICICI Bank', principal: rs(1_800_000), ratePercent: 10.25, startDate: at('00:00', -180), months: 12 },
    { id: 'loan-truck-b', vehicleId: ID.truckB, bank: 'SBI', principal: rs(2_400_000), ratePercent: 9.0, startDate: at('00:00', -180), months: 12 },
  ];
  db.collection('loans').insertMany(loans);
  db.collection('emis').insertMany([
    ...emiRows(loans[0], rs(3_500_000), 7),
    ...emiRows(loans[1], rs(158_000), 6, 6), // one overdue installment
    ...emiRows(loans[2], rs(212_000), 7),
  ]);
}
