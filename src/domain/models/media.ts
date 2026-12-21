/** A point on the map. */
export interface GeoPoint { lat: number; lng: number; accuracy?: number }

/** A captured photo with proof metadata. `capturedAt` is device time (UTC ISO). */
export interface PhotoValue {
  uri: string;
  capturedAt: string;
  lat?: number;
  lng?: number;
}
