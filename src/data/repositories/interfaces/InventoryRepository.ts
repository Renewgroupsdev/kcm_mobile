import { GoodsReceipt, GrnLine, IssueTarget, Paged, Photo, PurchaseRequest, ReturnCondition, StockIssue, StockReturn, DieselIssue, LostItemRecord, RepairRecord } from '@/domain/models';
import { HoldingView, ItemHistoryEvent, ItemLookup, ItemView, PurchaseOrderDetail, PurchaseOrderView, PurchaseRequestView, StockByStore } from '@/domain/models/views';

export interface IssueInput { itemId: string; storeId: string; qty: number; to: IssueTarget; photo: Photo; purpose?: string; returnable?: boolean; expectedReturnDate?: string }
export interface ItemFilters { search?: string; category?: string; storeId?: string; lowStock?: boolean; outOfStock?: boolean; idle?: boolean; page?: number; pageSize?: number }
export interface ReturnInput { itemId: string; storeId: string; qty: number; from: IssueTarget; condition: ReturnCondition; remark?: string; photo?: Photo }
export interface DieselInput { vehicleId: string; litres: number; storeId: string; engineHours?: number; meterPhoto?: Photo }
export interface PurchaseRequestInput { itemId: string; qty: number; reason: string; siteId: string; storeId?: string; requiredDate: string; priority?: 'LOW' | 'NORMAL' | 'URGENT'; confirmNoTransfer?: boolean }
export interface GrnInput { poId: string; invoiceNo: string; vehicleNo?: string; lines: GrnLine[]; photos: Photo[]; supplierEwayNo?: string; checklist?: Record<string, boolean>; remarks?: string }

export interface InventoryRepository {
  items(params?: ItemFilters): Promise<Paged<ItemView>>;
  holdings(itemId?: string): Promise<HoldingView[]>;
  /** Scan result: item + stock in ALL stores + recent history. @throws ApiError NOT_FOUND */
  byBarcode(code: string): Promise<ItemLookup>;
  stock(itemId: string): Promise<StockByStore[]>;
  history(itemId: string): Promise<ItemHistoryEvent[]>;
  /** FIFO issue. @throws ApiError INSUFFICIENT_STOCK (nothing changes) */
  issue(input: IssueInput): Promise<StockIssue>;
  returnItem(input: ReturnInput): Promise<StockReturn>;
  issueDiesel(input: DieselInput): Promise<DieselIssue>;
  purchaseRequests(): Promise<PurchaseRequestView[]>;
  /** @throws ApiError CONFLICT (details.locations) when stock exists elsewhere and not confirmed */
  createPurchaseRequest(input: PurchaseRequestInput): Promise<PurchaseRequest>;
  purchaseOrders(status?: 'OPEN' | 'PARTIAL' | 'CLOSED'): Promise<PurchaseOrderView[]>;
  purchaseOrder(id: string): Promise<PurchaseOrderDetail>;
  receiveGoods(input: GrnInput): Promise<GoodsReceipt>;
  recordLost(input: { itemId: string; employeeId: string; reason: string; chargeToEmployee?: number }): Promise<LostItemRecord>;
  repairReceived(id: string, input: { status: 'RECEIVED_BACK' | 'REPLACED'; oldPartNo?: string; newPartNo?: string; warrantyClaim?: string; batterySerial?: string }): Promise<RepairRecord>;
}
