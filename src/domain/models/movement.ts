import { ID, ISODate, Paise, Photo } from './common';
import { ApprovalStep } from './fund';

export type MovementReason = 'SITE_WORK' | 'SITE_TO_SITE' | 'RETURN' | 'REPAIR' | 'SALE';
export type MovementStatus = 'AWAITING_APPROVAL' | 'APPROVED_PENDING_DISPATCH' | 'REJECTED' | 'IN_TRANSIT' | 'ARRIVED';
export type MovementProcess = 'NONE' | 'NORMAL' | 'SPECIAL';
export interface MachineryMovement {
  id: ID; vehicleId: ID; reason: MovementReason; value: Paise; hsn: string; fromPlace: string; toPlace: string;
  toSiteId?: ID; distanceKm: number; date: ISODate; transporterName: string; transportVehicleNo: string; challanNo: string;
  process: MovementProcess; mdApproval?: ApprovalStep; ewayBillNo?: string; ewayValidUntil?: ISODate;
  arrival?: { confirmedBy: ID; at: ISODate; photo: Photo; /** Photo GPS was outside the destination boundary. */ outsideSite?: boolean; reason?: string };
}
