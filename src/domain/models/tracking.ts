import { GeoPoint, ID, ISODate, Paise, Photo } from './common';

/** Immutable sensor reading. */
export interface TrackingReading {
  readonly id: ID; readonly vehicleId: ID; readonly ts: ISODate; readonly lat: number; readonly lng: number;
  readonly speed: number; readonly fuelLitres: number; readonly ignitionOn: boolean;
}
export interface EngineSpan { on: ISODate; off: ISODate }
export interface DailyTrackingSummary {
  id: ID; vehicleId: ID; date: ISODate; siteId?: ID; arrivalAt?: ISODate; leftAt?: ISODate; route: GeoPoint[]; distanceKm: number;
  engineSpans: EngineSpan[]; engineHours: number; fuelStart: number; fuelFilled: number; fuelUsed: number; fuelEnd: number; litresPerHour: number;
}
export type AlertType =
  | 'LEFT_SITE' | 'WRONG_SITE' | 'MOVED_OUTSIDE_TIME' | 'FUEL_DROP' | 'FUEL_DROP_ENGINE_OFF' | 'FUEL_BILL_DIFF'
  | 'LOW_FUEL' | 'ENGINE_ON_OUTSIDE_TIME' | 'ENGINE_OFF_DURING_TIME' | 'NO_READINGS';
export type AlertStatus = 'OPEN' | 'REASON_GIVEN' | 'CLOSED';
export interface TrackingAlert {
  id: ID; type: AlertType; vehicleId: ID; siteId?: ID; at: ISODate; location: GeoPoint; details: string;
  status: AlertStatus; reason?: string; remark?: string; dedupeKey: string; reasonBy?: ID; reasonAt?: ISODate;
  /** Office closed the alert (reason checked). */ closedBy?: ID; closedAt?: ISODate; /** Office asked the operator for a reason. */ askedAt?: ISODate; askedBy?: ID;
}
export interface DieselBill { id: ID; vehicleId: ID; date: ISODate; litres: number; rate: Paise; amount: Paise; station: string; photo?: Photo }
