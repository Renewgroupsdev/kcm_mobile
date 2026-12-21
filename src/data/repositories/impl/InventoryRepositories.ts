import { api, EP } from '@/core/api';
import { DieselIssue, GoodsReceipt, LostItemRecord, Paged, PurchaseRequest, RepairRecord, StockIssue, StockReturn } from '@/domain/models';
import {
  HoldingView, ItemHistoryEvent, ItemLookup, ItemView, PurchaseOrderDetail, PurchaseOrderView, PurchaseRequestView, StockByStore,
} from '@/domain/models/views';
import { cleanQuery } from '@/data/mappers';
import { DieselInput, GrnInput, ItemFilters, InventoryRepository, IssueInput, PurchaseRequestInput, ReturnInput } from '../interfaces';

export class ApiInventoryRepository implements InventoryRepository {
  items(params: ItemFilters = {}) { return api.get<Paged<ItemView>>(EP.items, cleanQuery({ ...params, lowStock: params.lowStock ? 'true' : undefined, outOfStock: params.outOfStock ? 'true' : undefined, idle: params.idle ? 'true' : undefined })); }
  holdings(itemId?: string) { return api.get<HoldingView[]>(EP.holdings, cleanQuery({ itemId })); }
  byBarcode(code: string) { return api.get<ItemLookup>(EP.itemByBarcode(encodeURIComponent(code))); }
  stock(itemId: string) { return api.get<StockByStore[]>(EP.itemStock(itemId)); }
  history(itemId: string) { return api.get<ItemHistoryEvent[]>(EP.itemHistory(itemId)); }
  issue(input: IssueInput) { return api.post<StockIssue>(EP.stockIssues, input); }
  returnItem(input: ReturnInput) { return api.post<StockReturn>(EP.stockReturns, input); }
  issueDiesel(input: DieselInput) { return api.post<DieselIssue>(EP.dieselIssues, input); }
  purchaseRequests() { return api.get<PurchaseRequestView[]>(EP.purchaseRequests); }
  createPurchaseRequest(input: PurchaseRequestInput) { return api.post<PurchaseRequest>(EP.purchaseRequests, input); }
  purchaseOrders(status?: 'OPEN' | 'PARTIAL' | 'CLOSED') { return api.get<PurchaseOrderView[]>(EP.purchaseOrders, cleanQuery({ status })); }
  purchaseOrder(id: string) { return api.get<PurchaseOrderDetail>(EP.purchaseOrder(id)); }
  receiveGoods(input: GrnInput) { return api.post<GoodsReceipt>(EP.goodsReceipts, input); }
  recordLost(input: { itemId: string; employeeId: string; reason: string; chargeToEmployee?: number }) {
    return api.post<LostItemRecord>(EP.lostItems, input);
  }
  repairReceived(id: string, input: { status: 'RECEIVED_BACK' | 'REPLACED'; oldPartNo?: string; newPartNo?: string; warrantyClaim?: string; batterySerial?: string }) {
    return api.post<RepairRecord>(EP.repairReceived(id), input);
  }
}
