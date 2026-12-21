import { useQuery } from '@tanstack/react-query';
import { AlertStatus } from '@/domain/models';
import { AlertFilters, FleetFilters } from '@/domain/models/views';
import { DispatchInput, ReceiveInput, repositories as r, TransferInput } from '@/data/repositories';
import { qk } from './queryKeys';
import { useApiMutation } from './useApiMutation';

const trKeys = () => [['transfers'], ['transfer'], ['gatePass'], ['itemStock'], ['notifications']];

export const useTransfers = (status?: string) => useQuery({ queryKey: qk.transfers(status), queryFn: () => r.transfer.list(status) });
export const useTransfer = (id: string) => useQuery({ queryKey: qk.transfer(id), queryFn: () => r.transfer.get(id), enabled: !!id });
export const useGatePass = (id: string) => useQuery({ queryKey: qk.gatePass(id), queryFn: () => r.transfer.gatePass(id), enabled: !!id });
export const useCreateTransfer = () => useApiMutation((v: TransferInput) => r.transfer.create(v), trKeys);
export const useApproveTransfer = () => useApiMutation((v: { id: string; action: 'APPROVE' | 'REJECT'; remark?: string }) => r.transfer.approve(v.id, v.action, v.remark), trKeys);
export const useDispatchTransfer = () => useApiMutation((v: { id: string; input: DispatchInput }) => r.transfer.dispatch(v.id, v.input), trKeys);
export const useReceiveTransfer = () => useApiMutation((v: { id: string; input: ReceiveInput }) => r.transfer.receive(v.id, v.input), trKeys);
export const useGatePassByQr = (code: string | null) => useQuery({ queryKey: ['gatePass', 'qr', code], queryFn: () => r.transfer.gatePassByQr(code as string), enabled: !!code, retry: false });
export const useReturnables = (overdueOnly?: boolean) => useQuery({ queryKey: ['returnables', overdueOnly ?? false], queryFn: () => r.transfer.returnables(overdueOnly) });
export const useRepairs = (status?: string) => useQuery({ queryKey: ['repairs', status ?? 'all'], queryFn: () => r.transfer.repairs(status) });
export const useDecidePurchaseRequest = () => useApiMutation((v: { id: string; action: 'APPROVE' | 'REJECT'; remark?: string }) => r.transfer.decidePurchaseRequest(v.id, v.action, v.remark), [['approvals'], ['purchaseRequests'], ['badges']]);

/** Fleet polls every 30 s only while `live` (screen focused). */
export const useFleet = (f: FleetFilters = {}, live = true) => useQuery({ queryKey: qk.fleet(JSON.stringify(f)), queryFn: () => r.tracking.fleet(f), refetchInterval: live ? 30_000 : false });
export const useMapLayers = () => useQuery({ queryKey: ['mapLayers'], queryFn: () => r.tracking.mapLayers(), staleTime: 10 * 60_000 });
export const useOfflineDevices = () => useQuery({ queryKey: ['offlineDevices'], queryFn: () => r.tracking.offlineDevices() });
export const useLiveVehicle = (id: string, live = true) => useQuery({ queryKey: qk.live(id), queryFn: () => r.tracking.live(id), enabled: !!id, refetchInterval: live ? 15_000 : false });
export const useTrackingDay = (id: string, date?: string) => useQuery({ queryKey: qk.trackingDay(id, date), queryFn: () => r.tracking.day(id, date), enabled: !!id, retry: false });
export const useAlerts = (f: AlertFilters | AlertStatus = {}) => useQuery({ queryKey: qk.alerts(JSON.stringify(f)), queryFn: () => r.tracking.alerts(f) });
export const useAlert = (id: string) => useQuery({ queryKey: qk.alert(id), queryFn: () => r.tracking.alert(id), enabled: !!id });
const alertKeys = () => [['alerts'], ['alert'], ['fleet'], ['live'], ['notifications'], ['badges'], ['vehicleHistory']];
export const useGiveAlertReason = () => useApiMutation((v: { id: string; reason: string; remark: string; resolve?: boolean }) => r.tracking.giveReason(v.id, v.reason, v.remark, v.resolve), alertKeys);
export const useAskOperator = () => useApiMutation((id: string) => r.tracking.askOperator(id), alertKeys);
export const useAddDieselBill = () => useApiMutation((v: Parameters<typeof r.tracking.addDieselBill>[0]) => r.tracking.addDieselBill(v), [['alerts'], ['fleet']]);
