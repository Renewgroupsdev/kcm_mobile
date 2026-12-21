import { MockDatabase } from '../db';
import { inventoryNeedsEway } from '@/domain/rules';
import {
  DieselIssue, GatePass, GoodsReceipt, Item, LostItemRecord, PurchaseOrder, PurchaseRequest, RepairRecord, StockLot, StockTransfer,
} from '@/domain/models';
import { appConfig } from './core';
import { ID } from './ids';
import { at, day, photo, rand, rs } from './helpers';

type Row = [code: string, desc: string, cat: string, unit: string, hsn: string, rateRs: number, serial?: boolean];

const rows: Row[] = [
  ['OILF-01', 'Oil filter – crane engine', 'FILTER', 'NOS', '84212300', 650],
  ['OILF-02', 'Oil filter – JCB', 'FILTER', 'NOS', '84212300', 480],
  ['AIRF-01', 'Air filter element', 'FILTER', 'NOS', '84213100', 1250],
  ['FUEL-01', 'Fuel filter', 'FILTER', 'NOS', '84212300', 540],
  ['HYDF-01', 'Hydraulic return filter', 'FILTER', 'NOS', '84212300', 2100],
  ['TYRE-01', 'Tyre 1000-20 (truck)', 'TYRE', 'NOS', '40112000', 20000],
  ['TYRE-02', 'Tyre 16.9-24 (JCB rear)', 'TYRE', 'NOS', '40118000', 38000],
  ['TUBE-01', 'Tube 1000-20', 'TYRE', 'NOS', '40131000', 1800],
  ['HOSE-01', 'Hydraulic hose 1/2" x 1 m', 'HYDRAULIC', 'NOS', '40093100', 1850],
  ['HOSE-02', 'Hydraulic hose 3/4" x 1.5 m', 'HYDRAULIC', 'NOS', '40093100', 2950],
  ['SEAL-01', 'Hydraulic cylinder seal kit', 'HYDRAULIC', 'SET', '84849000', 3200],
  ['PUMP-01', 'Hydraulic pump (gear)', 'HYDRAULIC', 'NOS', '84136090', 48000, true],
  ['GRSE-01', 'Grease EP2 – 18 kg', 'LUBRICANT', 'BKT', '27101981', 4200],
  ['ENOIL-01', 'Engine oil 15W40 – 20 L', 'LUBRICANT', 'CAN', '27101981', 6800],
  ['HYDO-01', 'Hydraulic oil 68 – 210 L', 'LUBRICANT', 'BRL', '27101981', 21000],
  ['COOL-01', 'Coolant – 5 L', 'LUBRICANT', 'CAN', '38200000', 950],
  ['BATT-01', 'Battery 12V 180Ah', 'ELECTRICAL', 'NOS', '85071000', 14500, true],
  ['BATT-02', 'Battery 12V 100Ah', 'ELECTRICAL', 'NOS', '85071000', 9200, true],
  ['ALT-01', 'Alternator 24V', 'ELECTRICAL', 'NOS', '85115000', 12500, true],
  ['STAR-01', 'Starter motor 24V', 'ELECTRICAL', 'NOS', '85114000', 15500, true],
  ['BULB-01', 'Head lamp bulb 24V', 'ELECTRICAL', 'NOS', '85392100', 180],
  ['WIRE-01', 'Wire rope 20 mm (per m)', 'CRANE', 'MTR', '73121000', 520],
  ['WIRE-02', 'Wire rope 26 mm (per m)', 'CRANE', 'MTR', '73121000', 780],
  ['HOOK-01', 'Crane hook 20 T', 'CRANE', 'NOS', '84259900', 38000, true],
  ['SHAK-01', 'Bow shackle 12 T', 'CRANE', 'NOS', '73269099', 1450],
  ['SLNG-01', 'Web sling 5 T x 3 m', 'CRANE', 'NOS', '56079090', 2200],
  ['GEN-01', 'Generator 25 kVA', 'GENERATOR', 'NOS', '85021200', 285000, true],
  ['GEN-02', 'Generator 10 kVA', 'GENERATOR', 'NOS', '85021100', 120000, true],
  ['BRKP-01', 'Brake pad set', 'SPARES', 'SET', '87083000', 3800],
  ['CLUT-01', 'Clutch plate', 'SPARES', 'NOS', '87089300', 6200],
  ['BUCK-01', 'JCB bucket teeth', 'SPARES', 'NOS', '84314990', 950],
  ['PINS-01', 'Bucket pin & bush set', 'SPARES', 'SET', '84314990', 4700],
  ['BELT-01', 'Fan belt', 'SPARES', 'NOS', '40103900', 620],
  ['WELD-01', 'Welding rod 3.15 mm (box)', 'CONSUMABLE', 'BOX', '83111000', 1250],
  ['GLOV-01', 'Safety gloves (pair)', 'CONSUMABLE', 'PAIR', '61169900', 85],
  ['HELM-01', 'Safety helmet', 'CONSUMABLE', 'NOS', '65061010', 350],
  ['SPAN-01', 'Spanner set 8-32 mm', 'TOOLS', 'SET', '82041110', 3600],
  ['JACK-01', 'Hydraulic jack 20 T', 'TOOLS', 'NOS', '84225900', 7500],
  ['GRGN-01', 'Grease gun', 'TOOLS', 'NOS', '84248990', 1250],
  ['DIESEL', 'Diesel (HSD)', 'FUEL', 'L', '27101930', 92],
];

/** EAN-13 style barcode with a valid check digit. */
function ean13(n: number): string {
  const body = `890${String(1_000_000_00 + n * 7919).padStart(9, '0')}`.slice(0, 12);
  const sum = body.split('').reduce((s, d, i) => s + Number(d) * (i % 2 ? 3 : 1), 0);
  return body + ((10 - (sum % 10)) % 10);
}

/** ~40 items, FIFO stock lots in 3 stores, POs/GRNs, requests, transfers, gate passes, repairs, lost, diesel. */
export function seedInventory(db: MockDatabase): void {
  const items: Item[] = rows.map((r, i) => ({
    id: `item-${r[0].toLowerCase()}`, code: r[0], description: r[1], category: r[2], unit: r[3], hsn: r[4], rate: rs(r[5]),
    serialNo: r[6] ? `SN${2026}${String(i + 1).padStart(4, '0')}` : undefined, barcode: ean13(i + 1), isSerialized: !!r[6], assetCode: r[6] ? `AST-${i + 1}` : undefined,
  }));
  db.collection('items').insertMany(items);

  const lots: StockLot[] = [];
  const stores = [ID.storeMain, ID.storeS1, ID.storeS2];
  items.forEach((it, i) => {
    stores.forEach((st, si) => {
      if (si === 2 && i % 3 !== 0) {
        return;
      }
      const big = it.unit === 'L' ? 700 : it.rate > rs(20_000) ? 3 : 24;
      const n = si === 0 ? 2 : 1;
      for (let k = 0; k < n; k++) {
        const qty = Math.max(1, Math.round(big * (0.4 + rand(i * 7 + si * 3 + k) * 0.8)));
        lots.push({
          id: `lot-${it.code.toLowerCase()}-${si}-${k}`, itemId: it.id, storeId: st, qty: it.isSerialized ? Math.min(qty, 3) : qty,
          rate: Math.round(it.rate * (1 + k * 0.08)), receivedAt: at('10:00', -120 + k * 70 - si * 9),
        });
      }
    });
  });
  // Doc example: oil filter in the main store – old lot ₹650, newer lot ₹700 (FIFO).
  const oil = lots.filter(l => l.itemId === 'item-oilf-01' && l.storeId === ID.storeMain);
  oil[0].qty = 20; oil[0].rate = rs(650);
  oil[1].qty = 30; oil[1].rate = rs(700);
  db.collection('lots').insertMany(lots);

  const it = (code: string) => `item-${code.toLowerCase()}`;
  const prs: PurchaseRequest[] = [
    { id: 'pr-1', number: 'PR/2026/0011', date: at('10:00', -6), itemId: it('TYRE-01'), qty: 8, reason: 'Truck B tyres worn', siteId: ID.site2, storeId: ID.storeS2, requiredDate: day(5), status: 'ORDERED', requestedBy: ID.uStore },
    { id: 'pr-2', number: 'PR/2026/0012', date: at('10:00', -4), itemId: it('GEN-01'), qty: 2, reason: 'New site power', siteId: ID.site1, storeId: ID.storeMain, requiredDate: day(10), status: 'ORDERED', requestedBy: ID.uSite },
    { id: 'pr-3', number: 'PR/2026/0013', date: at('10:00', -2), itemId: it('HOSE-02'), qty: 6, reason: 'Crane A hose replacement', siteId: ID.site1, storeId: ID.storeS1, requiredDate: day(3), status: 'PENDING', requestedBy: ID.uStore },
    { id: 'pr-4', number: 'PR/2026/0014', date: at('10:00', -1), itemId: it('GRSE-01'), qty: 4, reason: 'Monthly greasing', siteId: ID.site2, storeId: ID.storeS2, requiredDate: day(4), status: 'APPROVED', requestedBy: ID.uSite },
    { id: 'pr-5', number: 'PR/2026/0010', date: at('10:00', -9), itemId: it('BATT-01'), qty: 2, reason: 'Duplicate request', siteId: ID.site1, storeId: ID.storeS1, requiredDate: day(1), status: 'REJECTED', requestedBy: ID.uStore },
  ];
  db.collection('purchaseRequests').insertMany(prs);

  const pos: PurchaseOrder[] = [
    { id: 'po-1', number: 'PO/2026/0021', date: at('10:00', -5), vendorId: 'ven-tyre', storeId: ID.storeS2, status: 'OPEN', lines: [{ itemId: it('TYRE-01'), qty: 8, rate: rs(20_000), gstPercent: 28, receivedQty: 0 }] },
    { id: 'po-2', number: 'PO/2026/0022', date: at('10:00', -10), vendorId: 'ven-power', storeId: ID.storeMain, status: 'PARTIAL', lines: [{ itemId: it('GEN-01'), qty: 2, rate: rs(285_000), gstPercent: 18, receivedQty: 1 }] },
    { id: 'po-3', number: 'PO/2026/0020', date: at('10:00', -25), vendorId: 'ven-spares', storeId: ID.storeMain, status: 'CLOSED', lines: [{ itemId: it('OILF-01'), qty: 20, rate: rs(650), gstPercent: 18, receivedQty: 20 }] },
  ];
  db.collection('purchaseOrders').insertMany(pos);
  const grns: GoodsReceipt[] = [
    { id: 'grn-1', number: 'GRN/2026/0031', date: at('11:00', -3), poId: 'po-2', invoiceNo: 'PG/INV/3345', vendorId: 'ven-power', vehicleNo: 'TN 09 AB 4411', storeId: ID.storeMain,
      lines: [{ itemId: it('GEN-01'), receivedQty: 1, damagedQty: 0, shortQty: 1, freeQty: 0 }], photos: [photo('grn-1')], receivedBy: ID.uStore },
    { id: 'grn-2', number: 'GRN/2026/0030', date: at('11:00', -24), poId: 'po-3', invoiceNo: 'SB/INV/9981', vendorId: 'ven-spares', vehicleNo: 'TN 21 CD 1200', storeId: ID.storeMain,
      lines: [{ itemId: it('OILF-01'), receivedQty: 20, damagedQty: 0, shortQty: 0, freeQty: 0 }], photos: [photo('grn-2')], receivedBy: ID.uStore },
  ];
  db.collection('grns').insertMany(grns);

  // Transfers in every status.
  const mk = (n: number, status: StockTransfer['status'], from: string, to: string, itemCode: string, qty: number, extra: Partial<StockTransfer> = {}): StockTransfer => {
    const item = items.find(x => x.code === itemCode) as Item;
    const value = qty * item.rate;
    return {
      id: `tr-${n}`, number: `TR/2026/${String(n).padStart(4, '0')}`, date: at('09:30', -(8 - n)), fromStoreId: from, toStoreId: to, lines: [{ itemId: item.id, qty }], value, status,
      returnable: false, ewayRequired: inventoryNeedsEway(value, appConfig.eway), requestedBy: ID.uSite, ...extra,
    };
  };
  const gp = (n: number, tr: string, issuedOffset: number, eway?: string): GatePass => ({
    id: `gp-${n}`, number: `GP/2026/${String(n).padStart(4, '0')}`, transferId: tr, issuedAt: at('12:00', issuedOffset), validUntil: at('12:00', issuedOffset + 1), ewayBillNo: eway,
  });
  const transfers: StockTransfer[] = [
    mk(1, 'REQUESTED', ID.storeMain, ID.storeS1, 'OILF-01', 10), // ₹6,500 – no e-way
    mk(2, 'APPROVED', ID.storeMain, ID.storeS2, 'TYRE-01', 4), // ₹80,000 – e-way required
    mk(3, 'DISPATCHED', ID.storeMain, ID.storeS1, 'FUEL-01', 20, { gatePassId: 'gp-3' }),
    mk(4, 'IN_TRANSIT', ID.storeMain, ID.storeS2, 'TYRE-01', 4, { gatePassId: 'gp-4', ewayBillNo: '291099887766' }),
    mk(5, 'COMPLETED', ID.storeS1, ID.storeMain, 'SPAN-01', 2, { gatePassId: 'gp-5', returnable: true, returnDueDate: day(-5) }), // returnable, overdue
    mk(6, 'REJECTED', ID.storeS2, ID.storeS1, 'GRGN-01', 1, { remark: 'Not available at source' }),
  ];
  db.collection('transfers').insertMany(transfers);
  db.collection('gatePasses').insertMany([gp(3, 'tr-3', 0), gp(4, 'tr-4', 0, '291099887766'), gp(5, 'tr-5', -7)]);
  db.setSequence('TR', 2026, 6); db.setSequence('GP', 2026, 5); db.setSequence('PR', 2026, 14); db.setSequence('PO', 2026, 22);
  db.setSequence('GRN', 2026, 31); db.setSequence('IS', 2026, 100); db.setSequence('RET', 2026, 0);

  const repairs: RepairRecord[] = [
    { id: 'rep-1', itemId: it('PUMP-01'), serialNo: 'SN20260012', sentOn: at('10:00', -14), vendorId: 'ven-spares', status: 'SENT' },
    { id: 'rep-2', itemId: it('BATT-01'), serialNo: 'SN20260017', sentOn: at('10:00', -30), status: 'REPLACED', oldPartNo: 'SN20260017', newPartNo: 'SN20260099' },
  ];
  db.collection('repairs').insertMany(repairs);
  const lost: LostItemRecord[] = [{ id: 'lost-1', itemId: it('GRGN-01'), employeeId: `emp-${ID.uOperator}`, date: at('10:00', -11), reason: 'Lost at site', chargeToEmployee: rs(1250) }];
  db.collection('lostItems').insertMany(lost);

  const veh = [ID.craneA, ID.craneD, ID.truckB, ID.jcbC, ID.poclainG, ID.craneA];
  const diesel: DieselIssue[] = veh.map((v, i) => ({ id: `di-${i + 1}`, vehicleId: v, litres: 60 + i * 10, storeId: i % 2 ? ID.storeS2 : ID.storeS1, date: at('08:30', -i), issuedBy: ID.uStore, amount: rs((60 + i * 10) * 92) }));
  db.collection('dieselIssues').insertMany(diesel);
}
