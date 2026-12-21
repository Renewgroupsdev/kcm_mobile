import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import { IST_OFFSET_MIN } from '@/core/utils/date';
import { GeoPoint, Photo } from '@/domain/models';
import { siteCenters } from './ids';

dayjs.extend(utc);

/** Rupees -> paise. */
export const rs = (rupees: number): number => Math.round(rupees * 100);

/** ISO for "today (IST) at HH:mm" shifted by `dayOffset` days. */
export function at(time: string, dayOffset = 0): string {
  const [h, m] = time.split(':').map(Number);
  return dayjs().utcOffset(IST_OFFSET_MIN).add(dayOffset, 'day').hour(h).minute(m).second(0).millisecond(0).utc().toISOString();
}

/** ISO for IST midnight, `dayOffset` days from today. */
export const day = (dayOffset = 0): string => at('00:00', dayOffset);

/** ISO for a fixed IST date. */
export const on = (y: number, mo: number, d: number, time = '10:00'): string => {
  const [h, m] = time.split(':').map(Number);
  return dayjs.utc(Date.UTC(y, mo - 1, d, h, m)).subtract(IST_OFFSET_MIN, 'minute').toISOString();
};

export const YEAR = dayjs().utcOffset(IST_OFFSET_MIN).year();

export const photo = (name: string, lat?: number, lng?: number, when = at('09:00')): Photo => ({
  uri: `mock://photos/${name}.jpg`, capturedAt: when, serverReceivedAt: when, lat, lng,
});

/** Square-ish polygon (~radiusM metres) around a point. */
export function boundary(c: GeoPoint, radiusM = 300): GeoPoint[] {
  const dLat = radiusM / 111_000;
  const dLng = radiusM / (111_000 * Math.cos((c.lat * Math.PI) / 180));
  return [
    { lat: c.lat + dLat, lng: c.lng - dLng }, { lat: c.lat + dLat, lng: c.lng + dLng },
    { lat: c.lat, lng: c.lng + dLng * 1.2 }, { lat: c.lat - dLat, lng: c.lng + dLng },
    { lat: c.lat - dLat, lng: c.lng - dLng }, { lat: c.lat, lng: c.lng - dLng * 1.2 },
  ];
}

/** Deterministic pseudo random (0..1) so seeds are stable. */
export function rand(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}


/** Centre of a seeded project site. */
export function siteLoc(siteId: string): GeoPoint {
  return siteId === 'site1' ? siteCenters.site1 : siteId === 'site2' ? siteCenters.site2 : siteCenters.site3;
}
