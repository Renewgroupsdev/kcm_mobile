import { ID, ISODate } from './common';
import { Role } from './user';

/** What the front office marked for one staff member on one day. */
export type AttendanceStatus = 'PRESENT' | 'ABSENT';
/** Roster state: not marked yet, or the mark. */
export type AttendanceState = 'NOT_MARKED' | AttendanceStatus;
/** Day state in a month view: a mark, or on long leave. */
export type DayStatus = AttendanceStatus | 'LEAVE';

/** One mark per employee per day (marking again the same day replaces it). */
export interface Attendance {
  id: ID; employeeId: ID;
  /** IST calendar date, YYYY-MM-DD. */
  date: string; status: AttendanceStatus;
  /** User id of the front-office user, and when. */
  markedBy: ID; markedAt: ISODate; remark?: string;
}

/**
 * Long leave. Active while `rejoinDate` is empty: the person is hidden from the daily list.
 * Covers `startDate` up to (not including) `rejoinDate`; the rejoin day is a normal working day.
 */
export interface StaffLeave {
  id: ID; employeeId: ID;
  /** IST dates, YYYY-MM-DD. */
  startDate: string; rejoinDate?: string; reason?: string;
  startedBy: ID; rejoinedBy?: ID;
}

/** One line of the daily list. */
export interface StaffAttendanceRow {
  employeeId: ID; name: string; phone: string; designation: string; role: Role;
  state: AttendanceState; markedAt?: ISODate; markedByName?: string; remark?: string;
}
/** Someone on long leave (not in the daily list). */
export interface StaffLeaveRow {
  leaveId: ID; employeeId: ID; name: string; phone: string; designation: string; role: Role;
  startDate: string; reason?: string; days: number;
}
export interface AttendanceSummary { total: number; present: number; absent: number; notMarked: number; onLeave: number }
export interface StaffAttendanceDay { date: string; summary: AttendanceSummary; rows: StaffAttendanceRow[]; onLeave: StaffLeaveRow[] }

/** One day in a staff member's month view. */
export interface AttendanceHistoryRow { date: string; status: DayStatus; markedAt?: ISODate; markedByName?: string; remark?: string }
export interface StaffAttendanceMonth {
  employeeId: ID; name: string; designation: string; role: Role; month: string; onLeaveNow: boolean;
  presentDays: number; absentDays: number; leaveDays: number; rows: AttendanceHistoryRow[];
}
