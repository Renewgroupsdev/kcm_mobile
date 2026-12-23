import { Attendance, AttendanceState, AttendanceSummary, StaffAttendanceRow, StaffLeave } from '@/domain/models';
import dayjs from 'dayjs';

/** NOT_MARKED when there is no record for the day. */
export function attendanceState(rec?: Pick<Attendance, 'status'> | null): AttendanceState {
  return rec ? rec.status : 'NOT_MARKED';
}

/** Leave covers startDate .. day before rejoinDate. Still open (no rejoinDate) = covers every day from startDate. */
export function isOnLeave(leave: Pick<StaffLeave, 'startDate' | 'rejoinDate'>, date: string): boolean {
  return date >= leave.startDate && (!leave.rejoinDate || date < leave.rejoinDate);
}
/** Long leave that has not ended yet. */
export const isLeaveOpen = (leave: Pick<StaffLeave, 'rejoinDate'>): boolean => !leave.rejoinDate;
/** The leave (if any) that covers a date. */
export const leaveOn = (leaves: StaffLeave[], date: string): StaffLeave | undefined => leaves.find(l => isOnLeave(l, date));

/** Days from start to `today` (a leave that began today is 0 days, shown as 1 by the screen). */
export const leaveDays = (startDate: string, today: string): number => Math.max(0, dayjs(today).diff(dayjs(startDate), 'day'));

/** Marking and leave only work for today's list. */
export const canMarkDate = (date: string, today: string): boolean => date === today;

export function summarizeAttendance(rows: Pick<StaffAttendanceRow, 'state'>[], onLeave: number): AttendanceSummary {
  return {
    total: rows.length,
    present: rows.filter(r => r.state === 'PRESENT').length,
    absent: rows.filter(r => r.state === 'ABSENT').length,
    notMarked: rows.filter(r => r.state === 'NOT_MARKED').length,
    onLeave,
  };
}

/** 0..1 share of the list that has a mark. */
export const markedShare = (s: Pick<AttendanceSummary, 'total' | 'notMarked'>): number => (s.total ? (s.total - s.notMarked) / s.total : 0);
