import { useQuery } from '@tanstack/react-query';
import { DieselInput, GrnInput, ItemFilters, IssueInput, PurchaseRequestInput, repositories as r, ReturnInput } from '@/data/repositories';
import { qk } from './queryKeys';
import { useApiMutation } from './useApiMutation';

const stockKeys = () => [['items'], ['itemStock'], ['itemHistory'], ['itemLookup'], ['purchaseOrders'], ['purchaseOrder'], ['holdings']];

export const useItems = (p: ItemFilters = {}) => useQuery({ queryKey: qk.items(p), queryFn: () => r.inventory.items(p) });
/** Barcode lookup; disabled until a code exists. */
export const useItemLookup = (code: string | null) => useQuery({ queryKey: qk.itemLookup(code ?? ''), queryFn: () => r.inventory.byBarcode(code as string), enabled: !!code, retry: false });
export const useHoldings = (itemId?: string) => useQuery({ queryKey: ['holdings', itemId ?? 'all'], queryFn: () => r.inventory.holdings(itemId) });
export const useItemStock = (id: string) => useQuery({ queryKey: qk.itemStock(id), queryFn: () => r.inventory.stock(id), enabled: !!id });
export const useItemHistory = (id: string) => useQuery({ queryKey: qk.itemHistory(id), queryFn: () => r.inventory.history(id), enabled: !!id });
export const usePurchaseRequests = () => useQuery({ queryKey: qk.purchaseRequests, queryFn: () => r.inventory.purchaseRequests() });
export const usePurchaseOrders = (status?: 'OPEN' | 'PARTIAL' | 'CLOSED') => useQuery({ queryKey: qk.purchaseOrders(status), queryFn: () => r.inventory.purchaseOrders(status) });
export const usePurchaseOrder = (id: string) => useQuery({ queryKey: qk.purchaseOrder(id), queryFn: () => r.inventory.purchaseOrder(id), enabled: !!id });

export const useIssueStock = () => useApiMutation((v: IssueInput) => r.inventory.issue(v), stockKeys);
export const useReturnStock = () => useApiMutation((v: ReturnInput) => r.inventory.returnItem(v), stockKeys);
export const useIssueDiesel = () => useApiMutation((v: DieselInput) => r.inventory.issueDiesel(v), stockKeys);
export const useCreatePurchaseRequest = () => useApiMutation((v: PurchaseRequestInput) => r.inventory.createPurchaseRequest(v), [qk.purchaseRequests, qk.fundInbox]);
export const useReceiveGoods = () => useApiMutation((v: GrnInput) => r.inventory.receiveGoods(v), stockKeys);
export const useRecordLost = () => useApiMutation((v: { itemId: string; employeeId: string; reason: string; chargeToEmployee?: number }) => r.inventory.recordLost(v), stockKeys);
export const useRepairReceived = () =>
  useApiMutation((v: { id: string; status: 'RECEIVED_BACK' | 'REPLACED'; oldPartNo?: string; newPartNo?: string; warrantyClaim?: string; batterySerial?: string }) => r.inventory.repairReceived(v.id, v), stockKeys);
