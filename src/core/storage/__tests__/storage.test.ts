import { getItem, setItem, removeItem, clearNamespace } from '@/core/storage/storage';

describe('storage', () => {
  it('round-trips typed values', async () => {
    await setItem('a.x', { n: 1 });
    expect(await getItem<{ n: number }>('a.x')).toEqual({ n: 1 });
    await removeItem('a.x');
    expect(await getItem('a.x')).toBeNull();
  });
  it('clears a namespace only', async () => {
    await setItem('ns.1', 1);
    await setItem('ns.2', 2);
    await setItem('keep', 3);
    await clearNamespace('ns.');
    expect(await getItem('ns.1')).toBeNull();
    expect(await getItem('keep')).toBe(3);
  });
});
