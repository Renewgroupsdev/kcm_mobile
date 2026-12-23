import { ID, ISODate } from './common';
import { Role } from './user';
import { VehicleStatus, VehicleType } from './vehicle';

/** Everything the "Assign work" screen can pick from, for one date. Busy / on-leave items come back flagged so the screen can grey them out. */
export interface AssignOptions {
  date: ISODate;
  customers: { id: ID; name: string }[];
  sites: { id: ID; name: string; customerId: ID; address: string }[];
  vehicles: { id: ID; name: string; regNo?: string; type: VehicleType; status: VehicleStatus; /** Already assigned that day. */ busy: boolean; unavailable: boolean }[];
  people: { employeeId: ID; name: string; phone: string; role: Role; onLeave: boolean; /** Jobs already planned that day. */ jobs: number }[];
}
export interface AssignmentInput { date: ISODate; siteId: ID; vehicleId: ID; employeeId: ID; startTime: string; endTime: string }
/** One planned job with names joined, for the assignments list. */
export interface AssignedJob {
  id: ID; date: ISODate; start: ISODate; end: ISODate; status: 'ASSIGNED' | 'STARTED' | 'COMPLETED';
  vehicleId: ID; vehicleName: string; vehicleType: VehicleType; siteId: ID; siteName: string; customerName?: string; employeeId: ID; personName: string; role?: Role;
}
