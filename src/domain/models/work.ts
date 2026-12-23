import { ID, ISODate, Paise, Photo, GeoPoint } from './common';

export type RateType = 'MONTHLY' | 'DAILY';
export type SundayPolicy = 'CHARGED' | 'COMPLIMENTARY';
export interface WorkOrder {
  id: ID; number: string; customerId: ID; siteId: ID; vehicleId: ID; rateType: RateType; rate: Paise;
  gstPercent: number; periodFrom: ISODate; periodTo: ISODate; sundayPolicy: SundayPolicy; version: number; terms: string;
}
export type AssignmentStatus = 'ASSIGNED' | 'STARTED' | 'COMPLETED';
export interface WorkAssignment {
  id: ID; workOrderId?: ID; employeeId: ID; vehicleId: ID; siteId: ID; date: ISODate;
  allocatedStart: ISODate; allocatedEnd: ISODate; status: AssignmentStatus;
}
export interface WorkLog {
  id: ID; assignmentId: ID; employeeId: ID; vehicleId: ID; siteId: ID;
  startPhoto: Photo; startTime: ISODate; startLocation?: GeoPoint;
  endPhoto?: Photo; endTime?: ISODate; endLocation?: GeoPoint;
  actualHours?: number; overtimeHours?: number; remark?: string;
  /** Start/end photo was taken outside the project-site boundary (still accepted, flagged for office). */
  outsideSite?: boolean;
}
export interface GadarErection {
  id: ID; serial: number; date: ISODate; siteId: ID; vehicleId: ID; gadarCount: number; totalDays: number; totalTons: number; enteredBy: ID; remark?: string; photo?: Photo;
  /** Creation instant: the entry can be edited by its creator only on the same IST day. */ createdAt?: ISODate;
}
export interface Gadar { id: ID; code: string; siteId?: ID; currentSiteName?: string; tons: number }
export type { Paise };
