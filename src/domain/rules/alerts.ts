import { AlertType, ID, ISODate, TrackingAlert } from '@/domain/models';

/** One alert per event: vehicle + type + start of the event window. */
export function dedupeKey(a: { vehicleId: ID; type: AlertType; eventWindowStart: ISODate }): string {
  return `${a.vehicleId}:${a.type}:${a.eventWindowStart}`;
}

/** Create an alert only if no alert with the same dedupe key exists. */
export function shouldCreate(existing: Pick<TrackingAlert, 'dedupeKey'>[], candidate: { dedupeKey: string }): boolean {
  return !existing.some(e => e.dedupeKey === candidate.dedupeKey);
}
