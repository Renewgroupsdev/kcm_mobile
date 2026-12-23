import { MockDatabase } from '../db';
import { Expense, ExpenseAdvance, Payslip } from '@/domain/models';
import { ID } from './ids';
import { at, photo, rs } from './helpers';

const cats = ['DIESEL', 'FOOD', 'REPAIR', 'TRAVEL', 'OTHER'];

/** Advances, 20 expenses, 3 months of payslips. */
export function seedHr(db: MockDatabase): void {
  const who = [ID.uOperator, ID.uDriver, ID.uEmployee, ID.uSite];
  const adv: ExpenseAdvance[] = who.map((u, i) => ({ id: `adv-${i + 1}`, employeeId: `emp-${u}`, amount: rs(20_000 + i * 5000), date: at('10:00', -12), givenBy: ID.uAcc }));
  adv.push({ id: 'adv-front', employeeId: `emp-${ID.uFront}`, amount: rs(50_000), date: at('10:00', -12), givenBy: ID.uMD, remark: 'Opening cash' });
  db.collection('advances').insertMany(adv);

  const exp: Expense[] = Array.from({ length: 20 }, (_, i) => ({
    id: `exp-${i + 1}`, employeeId: `emp-${who[i % 4]}`, date: at('18:00', -(i % 14)), category: cats[i % 5], amount: rs(300 + ((i * 937) % 4200)),
    billPhoto: photo(`bill-${i + 1}`), remark: i % 3 === 0 || cats[i % 5] === 'OTHER' ? 'Site expense' : undefined,
    status: i === 4 ? 'REJECTED' : i % 3 === 0 ? 'SUBMITTED' : 'VERIFIED', rejectReason: i === 4 ? 'Bill photo not readable' : undefined, createdAt: at('18:30', -(i % 14)),
    vehicleId: i % 2 ? ID.craneA : undefined, siteId: i % 2 ? ID.site1 : undefined,
  }));
  db.collection('expenses').insertMany(exp);

  const emps = db.collection('employees').all();
  const slips: Payslip[] = [];
  for (const e of emps) {
    for (const m of [9, 10, 11]) {
      const advDed = m === 11 ? rs(2_000) : 0;
      const gross = e.monthlySalary;
      const hra = Math.round(gross * 0.1);
      slips.push({
        id: `ps-${e.id}-${m}`, employeeId: e.id, month: `2026-${String(m).padStart(2, '0')}`, gross: gross + hra, advanceDeduction: advDed, increment: 0, net: gross + hra - advDed, attendanceDays: 26 - (m === 10 ? 1 : 0), workingDays: 26,
        lines: [
          { label: 'Basic', amount: gross, kind: 'EARNING' }, { label: 'HRA', amount: hra, kind: 'EARNING' },
          ...(advDed ? [{ label: 'Advance deduction', amount: advDed, kind: 'DEDUCTION' as const }] : []),
        ],
      });
    }
  }
  db.collection('payslips').insertMany(slips);
}
