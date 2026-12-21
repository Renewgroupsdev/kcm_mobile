import { ID, ISODate, Paise, Photo } from './common';

export interface Item {
  id: ID; code: string; description: string; category: string; unit: string; hsn: string; rate: Paise;
  imageUri?: string; serialNo?: string; barcode: string; assetCode?: string; isSerialized: boolean;
}
export interface StockLot { id: ID; itemId: ID; storeId: ID; qty: number; rate: Paise; receivedAt: ISODate }
export type RequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'ORDERED';
export interface PurchaseRequest {
  id: ID; number: string; date: ISODate; itemId: ID; qty: number; reason: string; siteId: ID; storeId: ID;
  requiredDate: ISODate; status: RequestStatus; requestedBy: ID; decidedBy?: ID; decisionRemark?: string; priority?: 'LOW' | 'NORMAL' | 'URGENT';
}
export type PoStatus = 'OPEN' | 'PARTIAL' | 'CLOSED';
export interface PoLine { itemId: ID; qty: number; rate: Paise; gstPercent: number; receivedQty: number }
export interface PurchaseOrder { id: ID; number: string; date: ISODate; vendorId: ID; storeId: ID; lines: PoLine[]; status: PoStatus; approval?: 'PENDING' | 'APPROVED' | 'REJECTED' }
export interface GrnLine { itemId: ID; receivedQty: number; damagedQty: number; shortQty: number; freeQty: number; serials?: string[] }
export interface GoodsReceipt {
  id: ID; number: string; date: ISODate; poId: ID; invoiceNo: string; vendorId: ID; vehicleNo: string; storeId: ID;
  lines: GrnLine[]; photos: Photo[]; receivedBy: ID;
  /** Supplier's e-way bill number, kept when the PO value is above the e-way limit. */ supplierEwayNo?: string; checklist?: Record<string, boolean>; remarks?: string; purchaseReturnSuggestion?: { itemId: ID; qty: number }[];
}
export type IssueTarget = { type: 'EMPLOYEE' | 'VEHICLE' | 'SITE'; id: ID };
export interface StockIssue {
  id: ID; number: string; date: ISODate; itemId: ID; storeId: ID; qty: number; to: IssueTarget; photo?: Photo;
  cost: Paise; consumed: { lotId: ID; qty: number; rate: Paise }[]; issuedBy: ID; serialNo?: string;
  purpose?: string; returnable?: boolean; expectedReturnDate?: ISODate;
}
export type ReturnCondition = 'OK' | 'DAMAGED' | 'LOST';
export interface StockReturn {
  id: ID; number: string; date: ISODate; itemId: ID; storeId: ID; qty: number; from: IssueTarget; condition: ReturnCondition; remark?: string; returnedTo: ID; photo?: Photo;
}
export type TransferStatus = 'REQUESTED' | 'APPROVED' | 'DISPATCHED' | 'IN_TRANSIT' | 'COMPLETED' | 'REJECTED';
export interface TransferLine { itemId: ID; qty: number; receivedQty?: number; shortQty?: number; damagedQty?: number }
export interface GatePass { id: ID; number: string; transferId: ID; issuedAt: ISODate; validUntil: ISODate; ewayBillNo?: string }
export interface StockTransfer {
  id: ID; number: string; date: ISODate; fromStoreId: ID; toStoreId: ID; lines: TransferLine[]; value: Paise; status: TransferStatus;
  returnable: boolean; returnDueDate?: ISODate; ewayRequired: boolean; ewayBillNo?: string; gatePassId?: ID; requestedBy: ID; remark?: string;
  transporter?: string; vehicleNo?: string; reason?: string; approvedBy?: ID; dispatchPhoto?: Photo; receivePhoto?: Photo; receiveRemark?: string;
  /** Short / damaged quantities found on receipt. */ discrepancy?: { itemId: ID; shortQty: number; damagedQty: number }[];
}
export interface RepairRecord { id: ID; itemId: ID; serialNo?: string; sentOn: ISODate; vendorId?: ID; status: 'SENT' | 'RECEIVED_BACK' | 'REPLACED'; oldPartNo?: string; newPartNo?: string; problem?: string; photo?: Photo; reportedBy?: ID; approvedBy?: ID; warrantyClaim?: string; batterySerial?: string; receivedOn?: ISODate }
export interface LostItemRecord { id: ID; itemId: ID; employeeId: ID; date: ISODate; reason: string; chargeToEmployee: Paise; waivedBy?: ID; reportedBy?: ID }
export interface DieselIssue { id: ID; vehicleId: ID; litres: number; storeId: ID; date: ISODate; issuedBy: ID; amount?: Paise; engineHours?: number; meterPhoto?: Photo }
