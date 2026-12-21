import React, { memo, useEffect, useMemo, useRef } from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import MapView, { Marker, Polygon, Polyline } from 'react-native-maps';
import { Icon } from '@/components/atoms';
import { IconName } from '@/components/atoms/Icon';
import { AppText } from '@/components/atoms/AppText';
import { makeStyles, useTheme } from '@/core/theme';
import { GeoPoint } from '@/domain/models';
import { FleetItem, MapLayers } from '@/domain/models/views';
import { MapStatus } from '@/domain/rules';

export const TYPE_ICON: Record<string, IconName> = { CRANE: 'crane', TRUCK: 'truck', POCLAIN: 'excavator', JCB: 'excavator', OTHER: 'car-pickup' };
const MAX_MARKERS = 60;

const useStyles = makeStyles(t => ({
  pin: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: t.colors.white },
  label: { marginTop: 2, paddingHorizontal: 6, borderRadius: 8, backgroundColor: t.colors.surface },
  col: { alignItems: 'center' },
  house: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: t.colors.primary },
}));

/** Marker colour per status: moving blue, stopped green, alert red, no signal grey. */
export function useStatusColor(): (s: MapStatus) => string {
  const c = useTheme().colors;
  return (s: MapStatus) => (s === 'MOVING' ? c.info : s === 'STOPPED' ? c.success : s === 'ALERT' ? c.danger : c.textMuted);
}

/** Custom marker. tracksViewChanges stays false (performance); `memo` keeps it from re-rendering on every poll. */
const VehicleMarker = memo(function VehicleMarker({ v, color, onPress }: { v: FleetItem; color: string; onPress: (id: string) => void }) {
  const s = useStyles();
  const c = useTheme().colors;
  return (
    <Marker coordinate={{ latitude: v.lat as number, longitude: v.lng as number }} tracksViewChanges={false} onPress={() => onPress(v.vehicleId)} accessibilityLabel={v.name}>
      <View style={s.col}>
        <View style={[s.pin, { backgroundColor: color }]}><Icon name={TYPE_ICON[v.type] ?? 'car-pickup'} size={18} color={c.white} /></View>
        <View style={s.label}><AppText variant="caption" bold>{v.name}</AppText></View>
      </View>
    </Marker>
  );
});

export interface FleetMapProps {
  layers?: MapLayers;
  vehicles?: FleetItem[];
  onSelect?: (id: string) => void;
  /** Today's route (live view / day history). */
  route?: GeoPoint[];
  stops?: { id: string; lat: number; lng: number; label?: string }[];
  /** Pin for one event (alert detail). */
  eventPin?: GeoPoint;
  center?: GeoPoint;
  style?: StyleProp<ViewStyle>;
}

/** Map for the whole tracking module: site boundaries (dashed green), store markers, vehicles, route. */
export function FleetMap({ layers, vehicles = [], onSelect, route, stops = [], eventPin, center, style }: FleetMapProps) {
  const s = useStyles();
  const c = useTheme().colors;
  const colorOf = useStatusColor();
  const ref = useRef<MapView>(null);
  const shown = useMemo(() => vehicles.filter(v => v.lat !== null && v.lng !== null).slice(0, MAX_MARKERS), [vehicles]);
  const first = center ?? route?.[0] ?? eventPin ?? (shown[0] ? { lat: shown[0].lat as number, lng: shown[0].lng as number } : layers?.sites[0]?.center) ?? { lat: 12.9, lng: 79.98 };

  useEffect(() => {
    const pts = [...(route ?? []), ...shown.map(v => ({ lat: v.lat as number, lng: v.lng as number })), ...(eventPin ? [eventPin] : [])];
    if (pts.length > 1) {
      ref.current?.fitToCoordinates(pts.map(p => ({ latitude: p.lat, longitude: p.lng })), { edgePadding: { top: 60, right: 40, bottom: 60, left: 40 }, animated: false });
    }
  }, [route, shown, eventPin]);

  return (
    <MapView ref={ref} style={style ?? { flex: 1 }} initialRegion={{ latitude: first.lat, longitude: first.lng, latitudeDelta: 0.15, longitudeDelta: 0.15 }} accessibilityLabel="map">
      {layers?.sites.map(site => (
        <Polygon key={site.id} coordinates={site.boundary.map(p => ({ latitude: p.lat, longitude: p.lng }))} strokeColor={c.success} fillColor={`${c.success}22`} strokeWidth={2} lineDashPattern={[8, 6]} />
      ))}
      {layers?.places.map(p => (
        <Marker key={p.id} coordinate={{ latitude: p.lat, longitude: p.lng }} title={p.name} tracksViewChanges={false}>
          <View style={s.house}><Icon name="home" size={15} color={c.white} /></View>
        </Marker>
      ))}
      {route && route.length > 1 ? <Polyline coordinates={route.map(p => ({ latitude: p.lat, longitude: p.lng }))} strokeColor={c.info} strokeWidth={4} /> : null}
      {stops.map(st => <Marker key={st.id} coordinate={{ latitude: st.lat, longitude: st.lng }} title={st.label} pinColor="orange" tracksViewChanges={false} />)}
      {shown.map(v => <VehicleMarker key={v.vehicleId} v={v} color={colorOf(v.mapStatus)} onPress={id => onSelect?.(id)} />)}
      {eventPin ? <Marker coordinate={{ latitude: eventPin.lat, longitude: eventPin.lng }} pinColor="red" /> : null}
    </MapView>
  );
}
