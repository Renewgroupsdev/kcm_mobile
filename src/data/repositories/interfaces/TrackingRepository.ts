import { GeoPoint, Photo, TrackingAlert } from '@/domain/models';
import { AlertDetail, AlertFilters, AlertView, DayHistory, DieselBillResult, FleetFilters, FleetItem, MapLayers } from '@/domain/models/views';

export type LiveVehicle = FleetItem & { route: GeoPoint[]; alerts: TrackingAlert[] };

export interface TrackingRepository {
  fleet(filters?: FleetFilters | string): Promise<FleetItem[]>;
  mapLayers(): Promise<MapLayers>;
  offlineDevices(): Promise<FleetItem[]>;
  live(vehicleId: string): Promise<LiveVehicle>;
  day(vehicleId: string, date?: string): Promise<DayHistory>;
  alerts(filters?: AlertFilters | string): Promise<AlertView[]>;
  alert(id: string): Promise<AlertDetail>;
  giveReason(id: string, reason: string, remark: string, resolve?: boolean): Promise<AlertView>;
  askOperator(id: string): Promise<AlertView>;
  addDieselBill(input: { vehicleId: string; date?: string; litres: number; rate: number; station: string; photo: Photo }): Promise<DieselBillResult>;
}
