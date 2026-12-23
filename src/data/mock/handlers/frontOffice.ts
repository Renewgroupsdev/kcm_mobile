import dayjs from 'dayjs';
import { errors } from '@/core/api/errors';
import { P } from '@/core/permissions';
import { istDate, nowISO } from '@/core/utils/date';
import {
  AttendanceHistoryRow, AttendanceStatus, DayStatus, Employee, Role, StaffAttendanceRow, StaffLeave, StaffLeaveRow,
} from '@/domain/models';
import { permissionsForRoles } from '@/core/permissions';
import { attendanceState, isLeaveOpen, leaveDays, leaveOn, summarizeAttendance } from '@/domain/rules';
import { MockDatabase } from '../db';
import { validated } from './hr';
import { Route } from './types';
import { notify, str } from './util';

const monthOf = (q: { month?: unknown }): string => (typeof q.month === 'string' && /^\d{4}-\d{2}$/.test(q.month) ? q.month : istDate(nowISO()).slice(0, 7));
const staffRoles = (db: MockDatabase): Role[] => db.collection('config').get('app')?.frontOffice.staffRoles ?? [];
const userName = (db: MockDatabase, id?: string): string | undefined => (id ? db.collection('users').get(id)?.name : undefined);

interface Staff { employee: Employee; role: Role; userId: string }

/** Every person the front office handles (their user holds one of the configured roles). */
export function allStaff(db: MockDatabase): Staff[] {
  const roles = staffRoles(db);
  const out: Staff[] = [];
  for (const u of db.collection('users').all()) {
    const role = u.roles.find(r => roles.includes(r));
    const employee = role && u.employeeId ? db.collection('employees').get(u.employeeId) : undefined;
    if (role && employee) {
      out.push({ employee, role, userId: u.id });
    }
  }
  return out;
}

/** Throws unless this employee is front-office staff. */
function staffOrThrow(db: MockDatabase, employeeId: string): Staff {
  if (!db.collection('employees').get(employeeId)) {
    throw errors.notFound('employee');
  }
  const s = allStaff(db).find(x => x.employee.id === employeeId);
  if (!s) {
    throw errors.forbidden();
  }
  return s;
}

export const leavesOf = (db: MockDatabase, employeeId: string): StaffLeave[] => db.collection('leaves').where(l => l.employeeId === employeeId);
const openLeave = (db: MockDatabase, employeeId: string): StaffLeave | undefined => leavesOf(db, employeeId).find(isLeaveOpen);
const markOf = (db: MockDatabase, employeeId: string, date: string) => db.collection('attendance').where(a => a.employeeId === employeeId && a.date === date)[0];

/** Today's list: people on leave are NOT in `rows`, they are in `onLeave`. */
function dayView(db: MockDatabase, date: string, query: { role?: unknown; search?: unknown }) {
  const today = istDate(nowISO());
  const roleFilter = typeof query.role === 'string' && query.role ? query.role : '';
  const search = typeof query.search === 'string' ? query.search.trim().toLowerCase() : '';
  const rows: StaffAttendanceRow[] = [];
  const onLeave: StaffLeaveRow[] = [];
  for (const { employee: e, role } of allStaff(db)) {
    const leave = leaveOn(leavesOf(db, e.id), date);
    if (leave) {
      onLeave.push({ leaveId: leave.id, employeeId: e.id, name: e.name, phone: e.phone, designation: e.designation, role, startDate: leave.startDate, reason: leave.reason, days: leaveDays(leave.startDate, today) + 1 });
      continue;
    }
    const rec = markOf(db, e.id, date);
    rows.push({
      employeeId: e.id, name: e.name, phone: e.phone, designation: e.designation, role, state: attendanceState(rec),
      markedAt: rec?.markedAt, markedByName: userName(db, rec?.markedBy), remark: rec?.remark,
    });
  }
  const sort = <T extends { name: string }>(a: T, b: T) => a.name.localeCompare(b.name);
  const summary = summarizeAttendance(rows, onLeave.length);
  const keep = (r: { name: string; phone: string; role: Role }) => (!roleFilter || r.role === roleFilter) && (!search || `${r.name} ${r.phone}`.toLowerCase().includes(search));
  return { date, summary, rows: rows.filter(keep).sort(sort), onLeave: onLeave.filter(keep).sort(sort) };
}

function mark(db: MockDatabase, staff: Staff, status: AttendanceStatus, by: string, remark?: string) {
  const today = istDate(nowISO());
  if (openLeave(db, staff.employee.id)) {
    throw errors.conflict('error.onLeave');
  }
  const prev = markOf(db, staff.employee.id, today);
  const data = { status, markedBy: by, markedAt: nowISO(), remark: remark || undefined };
  const rec = prev ? db.collection('attendance').update(prev.id, data) : db.collection('attendance').insert({ employeeId: staff.employee.id, date: today, ...data });
  if (!prev || prev.status !== status) {
    notify(db, [staff.userId], 'ATTENDANCE_MARKED', status === 'PRESENT' ? 'notification.attendance.present' : 'notification.attendance.absent', { name: staff.employee.name }, 'attendance', rec.id);
  }
  return rec;
}

const remarkOf = (body: Record<string, unknown>): string | undefined => (typeof body.remark === 'string' && body.remark.trim() ? body.remark.trim() : undefined);
const statusOf = (body: Record<string, unknown>): AttendanceStatus => {
  if (body.status !== 'PRESENT' && body.status !== 'ABSENT') {
    throw errors.validation('validation.required', { field: 'status' });
  }
  return body.status;
};

export const frontOfficeRoutes: Route[] = [
  {
    method: 'GET', path: '/frontoffice/staff', permissions: [P.ATTENDANCE_VIEW],
    // ?date=YYYY-MM-DD (not in the future; default today): saved marks of that day for everyone, people on leave listed separately.
    handler: ({ db, query }) => {
      const today = istDate(nowISO());
      const date = typeof query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(query.date) && query.date <= today ? query.date : today;
      return dayView(db, date, query);
    },
  },
  {
    // Saves the Present / Absent choices made on the screen (today). A person marked before is overwritten.
    method: 'POST', path: '/frontoffice/attendance/bulk', permissions: [P.ATTENDANCE_MARK],
    handler: ({ db, me, body }) => {
      const marks = Array.isArray(body.marks) ? (body.marks as Record<string, unknown>[]) : [];
      if (!marks.length) {
        throw errors.validation('validation.required', { field: 'marks' });
      }
      const staff = marks.map(m => ({ staff: staffOrThrow(db, str(m.employeeId, 'employeeId')), status: statusOf(m) }));
      staff.forEach(x => mark(db, x.staff, x.status, me().id));
      return { updated: staff.length };
    },
  },
  {
    // Long leave: from today the person is hidden from the list until rejoin.
    method: 'POST', path: '/frontoffice/leave/start', permissions: [P.ATTENDANCE_MARK],
    handler: ({ db, me, body }) => {
      const staff = staffOrThrow(db, str(body.employeeId, 'employeeId'));
      if (openLeave(db, staff.employee.id)) {
        throw errors.conflict('error.alreadyOnLeave');
      }
      const today = istDate(nowISO());
      const prev = markOf(db, staff.employee.id, today);
      if (prev) {
        db.collection('attendance').remove(prev.id);
      }
      const leave = db.collection('leaves').insert({ employeeId: staff.employee.id, startDate: today, reason: remarkOf({ remark: body.reason }), startedBy: me().id });
      notify(db, [staff.userId], 'ATTENDANCE_MARKED', 'notification.attendance.leave', { name: staff.employee.name }, 'leave', leave.id);
      return leave;
    },
  },
  {
    // Rejoin: the person is back in the list from today, not marked yet.
    method: 'POST', path: '/frontoffice/leave/rejoin', permissions: [P.ATTENDANCE_MARK],
    handler: ({ db, me, body }) => {
      const staff = staffOrThrow(db, str(body.employeeId, 'employeeId'));
      const leave = openLeave(db, staff.employee.id);
      if (!leave) {
        throw errors.conflict('error.notOnLeave');
      }
      const out = db.collection('leaves').update(leave.id, { rejoinDate: istDate(nowISO()), rejoinedBy: me().id });
      notify(db, [staff.userId], 'ATTENDANCE_MARKED', 'notification.attendance.rejoin', { name: staff.employee.name }, 'leave', leave.id);
      return out;
    },
  },
  {
    method: 'GET', path: '/frontoffice/staff/:employeeId/attendance', permissions: [P.ATTENDANCE_VIEW],
    handler: ({ db, params, query }) => {
      const { employee, role } = staffOrThrow(db, params.employeeId);
      const month = monthOf(query);
      const today = istDate(nowISO());
      const leaves = leavesOf(db, employee.id);
      const last = dayjs(`${month}-01`).endOf('month').format('YYYY-MM-DD');
      const to = last < today ? last : today;
      const rows: AttendanceHistoryRow[] = [];
      for (let d = dayjs(`${month}-01`); d.format('YYYY-MM-DD') <= to; d = d.add(1, 'day')) {
        const date = d.format('YYYY-MM-DD');
        const rec = markOf(db, employee.id, date);
        const status: DayStatus | undefined = leaveOn(leaves, date) ? 'LEAVE' : rec?.status;
        if (status) {
          rows.push({ date, status, markedAt: status === 'LEAVE' ? undefined : rec?.markedAt, markedByName: status === 'LEAVE' ? undefined : userName(db, rec?.markedBy), remark: rec?.remark });
        }
      }
      rows.reverse();
      const count = (s: DayStatus) => rows.filter(r => r.status === s).length;
      return {
        employeeId: employee.id, name: employee.name, designation: employee.designation, role, month, onLeaveNow: !!openLeave(db, employee.id),
        presentDays: count('PRESENT'), absentDays: count('ABSENT'), leaveDays: count('LEAVE'), rows,
      };
    },
  },
  {
    // Expenses this front-office user entered: ?month=YYYY-MM (by expense date) or ?date= (by entry day, default today).
    method: 'GET', path: '/frontoffice/expenses', permissions: [P.EXPENSE_PROXY],
    handler: ({ db, me, query }) => {
      const date = typeof query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(query.date) ? query.date : istDate(nowISO());
      const month = typeof query.month === 'string' && /^\d{4}-\d{2}$/.test(query.month) ? query.month : '';
      const who = typeof query.employeeId === 'string' ? query.employeeId : '';
      return db.collection('expenses').where(e => e.enteredBy === me().id && (!who || e.employeeId === who) && (month ? istDate(e.date).startsWith(month) : istDate(e.createdAt) === date))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map(e => ({ ...e, employeeName: db.collection('employees').get(e.employeeId)?.name ?? '' }));
    },
  },
  {
    // New staff member: an employee + a login (default password 1234) so they appear in attendance, expenses and every staff list.
    method: 'POST', path: '/frontoffice/employees', permissions: [P.EMPLOYEE_ADD],
    handler: ({ db, body }) => {
      const name = str(body.name, 'name').trim();
      const phone = str(body.phone, 'phone').trim();
      const role = str(body.role, 'role') as Role;
      if (!/^\d{10}$/.test(phone)) {
        throw errors.validation('error.invalidPhone');
      }
      if (!staffRoles(db).includes(role)) {
        throw errors.validation('validation.pattern');
      }
      if (db.collection('accounts').where(a => a.phone === phone).length) {
        throw errors.conflict('error.phoneExists');
      }
      const designation = typeof body.designation === 'string' && body.designation.trim() ? body.designation.trim() : role;
      const employee = db.collection('employees').insert({ name, phone, designation, monthlySalary: 0 });
      db.collection('users').insert({ id: `u-${employee.id}`, name, phone, roles: [role], permissions: permissionsForRoles([role]), scope: { siteIds: [], storeIds: [], vehicleIds: [] }, language: 'en', employeeId: employee.id });
      db.collection('accounts').insert({ id: `u-${employee.id}`, phone, password: '1234' });
      return employee;
    },
  },
  {
    method: 'POST', path: '/frontoffice/expenses', permissions: [P.EXPENSE_PROXY],
    handler: ({ db, me, body }) => {
      const { employee, userId } = staffOrThrow(db, str(body.employeeId, 'employeeId'));
      const exp = db.collection('expenses').insert({ employeeId: employee.id, ...validated(db, body), status: 'SUBMITTED', createdAt: nowISO(), enteredBy: me().id });
      notify(db, [userId], 'EXPENSE_ENTERED', 'notification.expense.entered', { name: me().name, amount: exp.amount }, 'expense', exp.id);
      return exp;
    },
  },
];
