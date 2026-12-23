import { MockDatabase } from '../db';
import { VehicleLift } from '@/domain/models';
import { at } from './helpers';
import { ID } from './ids';

const LOADS = ['Steel beams', 'Precast slabs', 'Machinery', 'Pipes', 'Containers', 'Shuttering'];

/** A week of crane work records for the two cranes (tons per day). */
export function seedLifts(db: MockDatabase): void {
  const cranes = [ID.craneA, ID.craneD];
  const rows: VehicleLift[] = [];
  cranes.forEach((vid, ci) => {
    const v = db.collection('vehicles').get(vid);
    for (let d = 0; d >= -8; d--) {
      if ((d + ci) % 4 === 0 && d !== 0) {
        continue;
      }
      rows.push({
        id: `lift-${vid}-${-d}`, vehicleId: vid, date: at('17:00', d), load: LOADS[(-d + ci) % LOADS.length], tons: Math.round((6 + ((-d * 7 + ci * 5) % 19) + 0.5) * 100) / 100,
        lifts: 3 + ((-d + ci) % 6), siteId: v?.currentAssignment?.siteId, customerId: v?.currentAssignment?.customerId, operatorId: v?.currentAssignment?.operatorId,
        enteredBy: ID.uFront, createdAt: at('17:30', d),
      });
    }
  });
  db.collection('lifts').insertMany(rows);
}
