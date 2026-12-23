import { ID, ISODate, Photo } from './common';
import { VehicleType } from './vehicle';

/** One crane work record: what was lifted and how many tons, on a day. Site / customer / operator come from the vehicle's current assignment. */
export interface VehicleLift {
  id: ID; vehicleId: ID; date: ISODate; /** What was lifted, e.g. "Steel beams". */ load: string; /** Total tons lifted that day (2 decimals). */ tons: number;
  /** Number of lifts, if known. */ lifts?: number; siteId?: ID; customerId?: ID; operatorId?: ID; remark?: string; photo?: Photo; enteredBy: ID; createdAt: ISODate;
}
export type VehicleLiftRow = VehicleLift & { siteName?: string; customerName?: string; operatorName?: string; enteredByName?: string };
export interface VehicleLiftsTab { from: ISODate; to: ISODate; totalTons: number; totalLifts: number; days: number; rows: VehicleLiftRow[] }
export interface LiftInput { date: string; load: string; tons: number; lifts?: number; remark?: string; photo?: Photo }
/** Front-office home card: crane tons today / this week, vehicles working, and the busiest cranes this week. */
export interface WorkSummary {
  today: { tons: number; lifts: number }; week: { tons: number; lifts: number; from: ISODate; to: ISODate };
  fleet: { total: number; working: number; idle: number; repair: number };
  /** Jobs planned for today (assigned, started or done). */ plannedToday: number;
  /** Vehicles working now (busiest today first), for the home card. */
  board: { vehicleId: ID; name: string; type: VehicleType; siteName?: string; operatorName?: string; todayTons: number }[];
}
