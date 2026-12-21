import { formatDocNumber, uuid } from '@/core/utils/id';

describe('id', () => {
  it('formatDocNumber', () => {
    expect(formatDocNumber('FR', 2026, 42)).toBe('FR/2026/0042');
  });
  it('uuid is v4 shaped and unique', () => {
    const a = uuid();
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(uuid()).not.toBe(a);
  });
});
