import { breakdownBy, daysIn, monthsIn, periodSpan, shiftAnchor, totalsByDay } from '../spend';

describe('spend analysis rules', () => {
  it('day / Monday-Sunday week / month spans', () => {
    expect(periodSpan('DAY', '2026-12-23')).toEqual({ from: '2026-12-23', to: '2026-12-23' });
    expect(periodSpan('WEEK', '2026-12-23')).toEqual({ from: '2026-12-21', to: '2026-12-27' });
    expect(periodSpan('WEEK', '2026-12-27')).toEqual({ from: '2026-12-21', to: '2026-12-27' });
    expect(periodSpan('WEEK', '2026-12-21')).toEqual({ from: '2026-12-21', to: '2026-12-27' });
    expect(periodSpan('MONTH', '2026-12-23')).toEqual({ from: '2026-12-01', to: '2026-12-31' });
  });
  it('shifts and lists days / months', () => {
    expect(shiftAnchor('DAY', '2026-12-23', -1)).toBe('2026-12-22');
    expect(shiftAnchor('WEEK', '2026-12-23', 1)).toBe('2026-12-30');
    expect(shiftAnchor('MONTH', '2026-12-23', -1)).toBe('2026-11-23');
    expect(daysIn(periodSpan('WEEK', '2026-12-23'))).toHaveLength(7);
    expect(monthsIn(periodSpan('WEEK', '2026-12-30'))).toEqual(['2026-12', '2027-01']);
    expect(monthsIn(periodSpan('MONTH', '2026-12-23'))).toEqual(['2026-12']);
  });
  it('totals per day keep empty days and ignore days outside the span', () => {
    const span = periodSpan('WEEK', '2026-12-23');
    const items = [{ amount: 100, d: '2026-12-21' }, { amount: 50, d: '2026-12-21' }, { amount: 70, d: '2026-12-23' }, { amount: 999, d: '2026-12-30' }];
    const t = totalsByDay(span, items, i => i.d);
    expect(t).toHaveLength(7);
    expect(t[0]).toEqual({ date: '2026-12-21', total: 150 });
    expect(t[1].total).toBe(0);
    expect(t.reduce((s, x) => s + x.total, 0)).toBe(220);
  });
  it('breakdown sorts biggest first with shares', () => {
    const b = breakdownBy([{ amount: 300, k: 'A' }, { amount: 100, k: 'B' }, { amount: 100, k: 'A' }], i => i.k);
    expect(b.map(x => x.key)).toEqual(['A', 'B']);
    expect(b[0]).toMatchObject({ total: 400, count: 2, share: 0.8 });
    expect(breakdownBy([], () => 'x')).toEqual([]);
  });
});
