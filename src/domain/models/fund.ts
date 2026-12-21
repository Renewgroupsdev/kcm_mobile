import { ID, ISODate, Paise, Photo } from './common';
import { Role } from './user';

export type FundPriority = 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
export type FundStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'PAID';
export type StageStatus = 'WAITING' | 'PENDING' | 'APPROVED' | 'REJECTED';
export interface FundLine { payeeName: string; purpose: string; billNo: string; billPhoto?: Photo; accountNo: string; ifsc: string; amount: Paise;
  /** Account-holder name on the bank proof (may differ from payeeName: typo or wrong party). */ accountHolderName?: string }
export interface ApprovalStep { stage: number; roleRequired: Role; status: StageStatus; byUserId?: ID; at?: ISODate; remark?: string }
export interface FundRequest {
  id: ID; number: string; date: ISODate; siteId: ID; department: string; requiredDate: ISODate; priority: FundPriority;
  lines: FundLine[]; total: Paise; status: FundStatus; currentStage: number; approvals: ApprovalStep[]; requestedBy: ID;
}
export type Decision = { action: 'APPROVE' | 'REJECT'; userId: ID; remark?: string; at: ISODate };
