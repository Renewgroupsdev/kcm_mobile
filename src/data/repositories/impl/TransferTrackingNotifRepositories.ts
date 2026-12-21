import { api, EP } from '@/core/api';
import { AlertDetail, AlertView, DayHistory, DieselBillResult, FleetItem, GatePassView, NotificationView, AlertFilters, FleetFilters, MapLayers, RepairView, ReturnableView, TransferView } from '@/domain/models/views';
import { cleanQuery } from '@/data/mappers';
import { LiveVehicle } from '../interfaces/TrackingRepository';
import { DispatchInput, NotificationRepository, ReceiveInput, TrackingRepository, TransferInput, TransferRepository } from '../interfaces';

export class ApiTransferRepository implements TransferRepository {
  list(status?: string) { return api.get<TransferView[]>(EP.transfers, cleanQuery({ status })); }
  get(id: string) { return api.get<TransferView>(EP.transfer(id)); }
  create(input: TransferInput) { return api.post<TransferView>(EP.transfers, input); }
  approve(id: string, action: 'APPROVE' | 'REJECT', remark?: string) { return api.post<TransferView>(action === 'APPROVE' ? EP.transferApprove(id) : EP.transferReject(id), { action, remark }); }
  dispatch(id: string, input: DispatchInput) { return api.post<TransferView>(EP.transferDispatch(id), input); }
  receive(id: string, input: ReceiveInput) { return api.post<TransferView>(EP.transferReceive(id), input); }
  gatePass(id: string) { return api.get<GatePassView>(EP.gatePass(id)); }
  gatePassByQr(code: string) { return api.get<GatePassView>(EP.gatePassByQr(encodeURIComponent(code))); }
  returnables(overdueOnly?: boolean) { return api.get<ReturnableView[]>(EP.returnables, cleanQuery({ overdue: overdueOnly ? 'true' : undefined })); }
  repairs(status?: string) { return api.get<RepairView[]>(EP.repairs, cleanQuery({ status })); }
  decidePurchaseRequest(id: string, action: 'APPROVE' | 'REJECT', remark?: string) { return api.post(EP.prDecision(id), { action, remark }); }
}

export class ApiTrackingRepository implements TrackingRepository {
  fleet(f?: FleetFilters | string) { return api.get<FleetItem[]>(EP.trackingFleet, cleanQuery(typeof f === 'string' ? { search: f } : { ...f })); }
  mapLayers() { return api.get<MapLayers>(EP.trackingLayers); }
  offlineDevices() { return api.get<FleetItem[]>(EP.trackingOffline); }
  live(vehicleId: string) { return api.get<LiveVehicle>(EP.trackingLive(vehicleId)); }
  day(vehicleId: string, date?: string) { return api.get<DayHistory>(EP.trackingDay(vehicleId), cleanQuery({ date })); }
  alerts(f?: AlertFilters | string) { return api.get<AlertView[]>(EP.alerts, cleanQuery(typeof f === 'string' ? { status: f } : { ...f })); }
  alert(id: string) { return api.get<AlertDetail>(EP.alert(id)); }
  giveReason(id: string, reason: string, remark: string, resolve?: boolean) { return api.post<AlertView>(EP.alertReason(id), { reason, remark, resolve }); }
  askOperator(id: string) { return api.post<AlertView>(EP.alertAsk(id), {}); }
  addDieselBill(input: Parameters<TrackingRepository['addDieselBill']>[0]) { return api.post<DieselBillResult>(EP.dieselBills, input); }
}

export class ApiNotificationRepository implements NotificationRepository {
  list() { return api.get<NotificationView[]>(EP.notifications); }
  markRead(id: string) { return api.post<NotificationView>(EP.notificationRead(id), {}); }
  markAllRead() { return api.post<{ updated: number }>(EP.notificationsReadAll, {}); }
  remove(id: string) { return api.delete<{ id: string }>(EP.notification(id)); }
  registerDevice(input: { token: string; platform: 'android' | 'ios' }) { return api.post<{ id: string }>(EP.devicesRegister, input); }
}
