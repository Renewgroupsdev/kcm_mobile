import { attendanceState, canMarkDate, isLeaveOpen, isOnLeave, leaveDays, leaveOn, markedShare, summarizeAttendance } from '../attendance';

describe('attendance rules', () => {
  it('state', () => {
    expect(attendanceState(undefined)).toBe('NOT_MARKED');
    expect(attendanceState({ status: 'PRESENT' })).toBe('PRESENT');
    expect(attendanceState({ status: 'ABSENT' })).toBe('ABSENT');
  });
  it('leave covers start .. day before rejoin; open leave has no end', () => {
    const closed = { startDate: '2026-11-03', rejoinDate: '2026-11-10' };
    expect(isOnLeave(closed, '2026-11-02')).toBe(false);
    expect(isOnLeave(closed, '2026-11-03')).toBe(true);
    expect(isOnLeave(closed, '2026-11-09')).toBe(true);
    expect(isOnLeave(closed, '2026-11-10')).toBe(false);
    expect(isOnLeave({ startDate: '2026-11-03' }, '2027-01-01')).toBe(true);
    expect(isLeaveOpen({})).toBe(true);
    expect(isLeaveOpen(closed)).toBe(false);
  });
  it('leaveOn finds the covering leave', () => {
    const l = { id: 'l', employeeId: 'e', startDate: '2026-11-03', rejoinDate: '2026-11-05', startedBy: 'u' };
    expect(leaveOn([l], '2026-11-04')).toBe(l);
    expect(leaveOn([l], '2026-11-05')).toBeUndefined();
  });
  it('leave days and mark date', () => {
    expect(leaveDays('2026-11-03', '2026-11-10')).toBe(7);
    expect(leaveDays('2026-11-10', '2026-11-10')).toBe(0);
    expect(canMarkDate('2026-11-10', '2026-11-10')).toBe(true);
    expect(canMarkDate('2026-11-09', '2026-11-10')).toBe(false);
  });
  it('summary and share', () => {
    const s = summarizeAttendance([{ state: 'PRESENT' }, { state: 'ABSENT' }, { state: 'NOT_MARKED' }, { state: 'PRESENT' }], 2);
    expect(s).toEqual({ total: 4, present: 2, absent: 1, notMarked: 1, onLeave: 2 });
    expect(markedShare(s)).toBe(0.75);
    expect(markedShare({ total: 0, notMarked: 0 })).toBe(0);
  });
});
