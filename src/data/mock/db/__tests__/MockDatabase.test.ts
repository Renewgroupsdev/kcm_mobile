import { ImmutableCollectionError } from '../Collection';
import { MockDatabase } from '../MockDatabase';

const seed = (db: MockDatabase) => {
  db.collection('customers').insertMany([
    { id: 'c1', name: 'A', gstin: 'g', address: 'a', contactPerson: 'p', phone: '1', creditDays: 30 },
    { id: 'c2', name: 'B', gstin: 'g', address: 'a', contactPerson: 'p', phone: '2', creditDays: 45 },
  ]);
  db.setSequence('FR', 2026, 42);
};

describe('MockDatabase', () => {
  it('seeds on first init, persists and reloads', async () => {
    const a = new MockDatabase();
    const spy = jest.fn(seed);
    await a.init(spy);
    expect(spy).toHaveBeenCalledTimes(1);
    a.collection('customers').update('c1', { name: 'A2' });
    await a.flush();

    const b = new MockDatabase(); // simulates app restart
    const spy2 = jest.fn(seed);
    await b.init(spy2);
    expect(spy2).not.toHaveBeenCalled();
    expect(b.collection('customers').get('c1')?.name).toBe('A2');
    expect(b.nextNumber('FR', 2026)).toBe('FR/2026/0043');
  });

  it('crud, filter, sort, paging', async () => {
    const db = new MockDatabase();
    await db.init(seed);
    const c = db.collection('customers');
    expect(c.count()).toBe(2);
    const p = c.list({ sort: (x, y) => y.name.localeCompare(x.name), page: 1, pageSize: 1 });
    expect(p).toMatchObject({ total: 2, page: 1, pageSize: 1 });
    expect(p.items[0].name).toBe('B');
    expect(c.where(x => x.creditDays > 40)).toHaveLength(1);
    c.insert({ name: 'C', gstin: 'g', address: 'a', contactPerson: 'p', phone: '3', creditDays: 1 });
    expect(c.count()).toBe(3);
    expect(c.remove('c1')).toBe(true);
    expect(() => c.insert({ id: 'c2', name: 'dup', gstin: '', address: '', contactPerson: '', phone: '', creditDays: 0 })).toThrow();
  });

  it('readings are immutable', async () => {
    const db = new MockDatabase();
    await db.init(seed);
    const r = db.collection('readings');
    r.insert({ id: 'r1', vehicleId: 'v', ts: 't', lat: 1, lng: 2, speed: 0, fuelLitres: 5, ignitionOn: true });
    expect(() => r.update('r1', { speed: 9 })).toThrow(ImmutableCollectionError);
    expect(() => r.remove('r1')).toThrow(ImmutableCollectionError);
  });

  it('resetDatabase re-seeds and drops changes', async () => {
    const db = new MockDatabase();
    await db.init(seed);
    db.collection('customers').remove('c1');
    await db.flush();
    await db.resetDatabase();
    expect(db.collection('customers').count()).toBe(2);
    expect(db.nextNumber('FR', 2026)).toBe('FR/2026/0043');
  });

  it('exports JSON', async () => {
    const db = new MockDatabase();
    await db.init(seed);
    expect(JSON.parse(db.exportDatabase()).customers).toHaveLength(2);
  });
});
