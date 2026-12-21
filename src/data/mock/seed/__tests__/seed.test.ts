import { MockDatabase } from '../../db';
import { seedDatabase } from '..';
import { billBalance, recalcTotal } from '@/domain/rules';

describe('seed', () => {
  const db = new MockDatabase();
  beforeAll(async () => {
    await db.init(seedDatabase);
  });

  it('has a demo user for each of the 10 roles with password 1234', () => {
    const users = db.collection('users').all();
    expect(users).toHaveLength(10);
    expect(new Set(users.flatMap(u => u.roles)).size).toBe(10);
    expect(db.collection('accounts').all().every(a => a.password === '1234')).toBe(true);
  });

  it('doc example: Customer A bill pending 54,380; FR total 1,30,881', () => {
    const bill = db.collection('bills').get('bill-101');
    expect(bill && billBalance(bill).totalPending).toBe(5438000);
    expect(bill?.total).toBe(36049000);
    const fr = db.collection('funds').get('fr-37');
    // seeded on purpose as a total mismatch: stored 1,30,881 vs lines 1,12,250
    expect(fr?.lines).toHaveLength(3);
    expect(fr && recalcTotal(fr.lines)).toBe(11225000);
    expect(fr?.total).toBe(13088100);
  });

  it('fleet: 12 vehicles, 8 with devices; tracking readings exist', () => {
    const v = db.collection('vehicles').all();
    expect(v).toHaveLength(12);
    expect(v.filter(x => x.devices.gps).length).toBe(8);
    expect(v.some(x => x.status === 'SOLD')).toBe(true);
    expect(db.collection('readings').count()).toBeGreaterThan(1000);
  });

  it('inventory: ~40 items, FIFO lots, POs in all states, transfers in all statuses', () => {
    expect(db.collection('items').count()).toBeGreaterThanOrEqual(38);
    expect(new Set(db.collection('purchaseOrders').all().map(p => p.status))).toEqual(new Set(['OPEN', 'PARTIAL', 'CLOSED']));
    expect(new Set(db.collection('transfers').all().map(t => t.status)).size).toBe(6);
    const oil = db.collection('lots').where(l => l.itemId === 'item-oilf-01' && l.storeId === 'st-main');
    expect(oil.map(l => l.rate)).toContain(65000);
  });

  it('12 forms, 7 alerts, next FR number continues', () => {
    expect(db.collection('forms').count()).toBe(12);
    expect(db.collection('alerts').count()).toBe(7);
    expect(db.nextNumber('FR', 2026)).toBe('FR/2026/0043');
  });
});
