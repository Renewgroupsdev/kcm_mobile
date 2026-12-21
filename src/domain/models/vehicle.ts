import { GeoPoint, ID, ISODate, Paise } from './common';

export type VehicleType = 'CRANE' | 'TRUCK' | 'POCLAIN' | 'JCB' | 'OTHER';
export type VehicleStatus = 'WORKING' | 'IDLE' | 'REPAIR' | 'SOLD';
export interface VehicleDevices { gps?: string; fuel?: string; ignition?: string }
export interface Vehicle {
  id: ID; name: string; regNo?: string; chassisNo: string; type: VehicleType; isRegistered: boolean;
  purchasePrice: Paise; tankCapacityL: number; devices: VehicleDevices; status: VehicleStatus;
  currentAssignment?: { customerId: ID; siteId: ID; startDate: ISODate; operatorId?: ID };
}
export type VehicleDocType = 'TAX' | 'INSURANCE' | 'FITNESS' | 'POLLUTION' | 'THIRD_PARTY';
export interface VehicleDocument {
  id: ID; vehicleId: ID; type: VehicleDocType; amount: Paise; issueDate: ISODate; expiryDate: ISODate; fileUri?: string;
}
export interface ServiceRecord { id: ID; vehicleId: ID; date: ISODate; description: string; amount: Paise; engineHours?: number }
export interface Loan { id: ID; vehicleId: ID; bank: string; principal: Paise; ratePercent: number; startDate: ISODate; months: number }
export type EmiStatus = 'PAID' | 'DUE' | 'OVERDUE';
export interface EmiInstallment {
  id: ID; loanId: ID; vehicleId: ID; dueDate: ISODate; amount: Paise; principal: Paise; interest: Paise; status: EmiStatus;
}
export type { GeoPoint };
