import { MockDatabase } from '../db';
import { applyDecision, buildApprovals, recalcTotal } from '@/domain/rules';
import { Decision, FundLine, FundRequest, FundStatus, MachineryMovement } from '@/domain/models';
import { appConfig } from './core';
import { ID } from './ids';
import { at, day, photo, rs } from './helpers';

const approvers = [ID.uStores, ID.uPurchase, ID.uChief, ID.uMD];
const line = (payee: string, purpose: string, billNo: string, amt: number, acc = '50100123456789', ifsc = 'HDFC0001234'): FundLine => ({ payeeName: payee, purpose, billNo, accountNo: acc, ifsc, amount: rs(amt) });

interface Spec { n: number; storedTotal?: number; site: string; dept: string; stage: number; end?: 'REJECTED' | 'PAID'; lines: FundLine[]; priority?: FundRequest['priority']; age: number }

const specs: Spec[] = [
  { n: 36, site: ID.site1, dept: 'Stores', stage: 1, age: 0, priority: 'URGENT', lines: [line('Sri Balaji Spares', 'Hydraulic hoses', 'SB-221', 24_500, '60200234567890', 'ICIC0004321')] },
  // Doc example: stored total ₹1,30,881 but the lines add up to ₹1,12,250 (labour line removed) = total mismatch; payee "United Tyres" vs bank proof "United Tyes".
  { n: 37, site: ID.site1, dept: 'Stores', stage: 2, age: 1, priority: 'HIGH', lines: [
    { ...line('United Tyres', 'Crane A tyres (4 nos)', 'UT-8841', 62_000), accountHolderName: 'United Tyes' }, line('Sri Balaji Spares', 'Filters & belts', 'SB-230', 31_250, '60200234567890', 'ICIC0004321'),
    line('Power Gen Traders', 'Generator service parts', 'PG-117', 19_000, '70300345678901', 'SBIN0005678') ], storedTotal: 13_088_100 / 100 },
  { n: 38, site: ID.site2, dept: 'Purchase', stage: 3, age: 2, lines: [line('Indian Oil Bunk – Oragadam', 'Diesel for Site 2', 'IO-5521', 185_000, '80500567890123', 'IOBA0002233')] },
  { n: 39, site: ID.site2, dept: 'Accounts', stage: 4, age: 3, priority: 'HIGH', lines: [line('HDFC Bank', 'Crane A EMI top-up', 'EMI-11', 350_000, '11100000000001', 'HDFC0000001')] },
  { n: 40, site: ID.site1, dept: 'Stores', stage: 4, age: 4, lines: [line('Power Gen Traders', 'Generator advance', 'PG-120', 95_000, '70300345678901', 'SBIN0005678')] },
  { n: 41, site: ID.site1, dept: 'Stores', stage: 4, end: 'PAID', age: 12, lines: [line('United Tyres', 'JCB C tyres', 'UT-8790', 48_000)] },
  { n: 34, site: ID.site2, dept: 'Stores', stage: 4, end: 'PAID', age: 20, lines: [line('Sri Balaji Spares', 'Seals', 'SB-190', 12_800, '60200234567890', 'ICIC0004321')] },
  { n: 35, site: ID.site2, dept: 'Purchase', stage: 2, end: 'REJECTED', age: 6, lines: [line('Unknown Traders', 'Spare parts (no bill)', 'NA', 75_000)] },
];

/** 8 fund requests across the 4-stage chain (pending 1..4, approved, rejected, paid). */
export function seedFunds(db: MockDatabase): void {
  const out: FundRequest[] = specs.map(s => {
    let req: FundRequest = {
      id: `fr-${s.n}`, number: `FR/2026/${String(s.n).padStart(4, '0')}`, date: at('10:00', -s.age), siteId: s.site, department: s.dept,
      requiredDate: day(2 - s.age), priority: s.priority ?? 'NORMAL', lines: s.lines, total: s.storedTotal !== undefined ? rs(s.storedTotal) : recalcTotal(s.lines), status: 'PENDING' as FundStatus,
      currentStage: 1, approvals: buildApprovals(appConfig.fundWorkflow), requestedBy: ID.uStore,
    };
    const decide = (action: Decision['action'], i: number) => {
      req = applyDecision(req, { action, userId: approvers[i], at: at('15:00', -s.age + 1), remark: action === 'REJECT' ? 'Bill not attached / not approved' : 'OK' });
    };
    for (let i = 0; i < s.stage - 1; i++) {
      decide('APPROVE', i);
    }
    if (s.end === 'REJECTED') {
      decide('REJECT', s.stage - 1);
    } else if (s.end === 'PAID') {
      decide('APPROVE', s.stage - 1);
      req = { ...req, status: 'PAID' };
    }
    return req;
  });
  db.collection('funds').insertMany(out);
  db.setSequence('FR', 2026, 42);
}

/** Machinery movements: SPECIAL waiting for MD, NORMAL with e-way bill, one arrived with photo. */
export function seedMovements(db: MockDatabase): void {
  const base = { transporterName: 'Sri Murugan Transports', date: day(0) };
  const list: MachineryMovement[] = [
    { ...base, id: 'mv-1', vehicleId: ID.craneA, reason: 'SITE_TO_SITE', value: rs(60_000_000), hsn: '84261100', fromPlace: 'Project site 1 – Oragadam', toPlace: 'Project site 3 – Chennai Port', toSiteId: ID.site3,
      distanceKm: 62, transportVehicleNo: 'TN 07 TL 9001', challanNo: 'CH/2026/0201', process: 'SPECIAL', mdApproval: { stage: 1, roleRequired: 'MD', status: 'PENDING' } },
    { ...base, id: 'mv-2', vehicleId: ID.jcbC, reason: 'SITE_TO_SITE', value: rs(2_500_000), hsn: '84295200', fromPlace: 'Main store', toPlace: 'Project site 2 – Irungattukottai', toSiteId: ID.site2,
      distanceKm: 14, transportVehicleNo: 'TN 07 TL 9002', challanNo: 'CH/2026/0202', process: 'NORMAL', ewayBillNo: '291012345678', ewayValidUntil: day(1) },
    { ...base, id: 'mv-3', vehicleId: ID.poclainG, reason: 'SITE_TO_SITE', value: rs(6_000_000), hsn: '84295100', fromPlace: 'Project site 1 – Oragadam', toPlace: 'Project site 2 – Irungattukottai', toSiteId: ID.site2, date: day(-3),
      distanceKm: 18, transportVehicleNo: 'TN 07 TL 9003', challanNo: 'CH/2026/0199', process: 'NORMAL', ewayBillNo: '291012345611', ewayValidUntil: day(-2),
      arrival: { confirmedBy: ID.uSite, at: at('14:20', -3), photo: photo('arrival-mv3', 12.8806, 80.0118, at('14:20', -3)) } },
  ];
  db.collection('movements').insertMany(list);
}
