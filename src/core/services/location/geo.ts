import { Linking, Platform } from 'react-native';
import { GeoPoint } from '@/domain/models/common';

/** Ray-casting point-in-polygon test (pure). Polygon needs 3+ points. */
export function isInsidePolygon(point: { lat: number; lng: number }, polygon: { lat: number; lng: number }[]): boolean {
  if (polygon.length < 3) {
    return false;
  }
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i];
    const b = polygon[j];
    const crosses = a.lat > point.lat !== b.lat > point.lat && point.lng < ((b.lng - a.lng) * (point.lat - a.lat)) / (b.lat - a.lat) + a.lng;
    if (crosses) {
      inside = !inside;
    }
  }
  return inside;
}

/** Distance in metres (haversine). */
export function distanceMeters(a: GeoPoint, b: GeoPoint): number {
  const R = 6371000;
  const rad = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Opens the maps app with driving directions. */
export async function openDirections(to: { lat: number; lng: number }, label = 'Destination'): Promise<void> {
  const q = `${to.lat},${to.lng}`;
  const url = Platform.select({
    ios: `http://maps.apple.com/?daddr=${q}&q=${encodeURIComponent(label)}`,
    default: `geo:0,0?q=${q}(${encodeURIComponent(label)})`,
  }) as string;
  await Linking.openURL(url);
}
