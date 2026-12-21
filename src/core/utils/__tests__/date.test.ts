import { diffHours, daysBetween, formatTime, formatDate, isOverdue } from '@/core/utils/date';

describe('date', () => {
  it('diffHours 2 decimals', () => {
    expect(diffHours('2026-11-05T03:30:00Z', '2026-11-05T12:00:00Z')).toBe(8.5);
  });
  it('formats in IST', () => {
    expect(formatTime('2026-11-05T03:30:00Z')).toBe('09:00 AM');
    expect(formatDate('2026-11-05T20:00:00Z')).toBe('06 Nov 2026');
  });
  it('daysBetween', () => {
    expect(daysBetween('2026-12-10T05:00:00Z', '2026-12-17T05:00:00Z')).toBe(7);
  });
  it('isOverdue', () => {
    expect(isOverdue('2000-01-01T00:00:00Z')).toBe(true);
    expect(isOverdue('2999-01-01T00:00:00Z')).toBe(false);
  });
});
