/** Shared primitives. Money = integer paise, dates = ISO-8601 UTC strings. */
export type ID = string;
export type ISODate = string;
export type Paise = number;

export interface GeoPoint { lat: number; lng: number; accuracy?: number }

/** A captured photo with proof metadata (device clock + GPS). */
export interface Photo { uri: string; capturedAt: ISODate; lat?: number; lng?: number; serverReceivedAt?: ISODate }
/** Alias used by the form engine. */
export type PhotoValue = Photo;

export interface Paged<T> { items: T[]; page: number; pageSize: number; total: number }

export interface AuditInfo { createdAt: ISODate; createdBy: ID; updatedAt: ISODate }
