import { MockDatabase } from '../db';
import { Attendance } from '@/domain/models';
import { istDate } from '@/core/utils/date';
import { ID } from './ids';
import { at } from './helpers';

const STAFF = [ID.uOperator, ID.uDriver, ID.uEmployee];

/** 7 days of marks for the staff the Front Office handles. Today: nobody is marked yet. One absent day for the employee. */
export function seedAttendance(db: MockDatabase): void {
  const rows: Attendance[] = [];
  for (let d = 0; d >= -6; d--) {
    STAFF.forEach((user, i) => {
      if (d === 0) {
        return;
      }
      const markedAt = at('09:10', d);
      rows.push({
        id: `att-${user}-${d}`, employeeId: `emp-${user}`, date: istDate(markedAt), status: d === -3 && i === 2 ? 'ABSENT' : 'PRESENT',
        markedBy: ID.uFront, markedAt, remark: d === -3 && i === 2 ? 'No information' : undefined,
      });
    });
  }
  db.collection('attendance').insertMany(rows);
}
