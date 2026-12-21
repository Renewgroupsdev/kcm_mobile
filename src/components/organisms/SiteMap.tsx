import React from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import MapView, { Marker, Polygon } from 'react-native-maps';
import { useTheme } from '@/core/theme';

export interface SiteMapProps {
  center: { lat: number; lng: number };
  boundary?: { lat: number; lng: number }[];
  /** Extra pins, e.g. my location. */
  pins?: { id: string; lat: number; lng: number; title?: string }[];
  style?: StyleProp<ViewStyle>;
  showsUserLocation?: boolean;
  zoom?: number;
}

/** Map with a site polygon + centre pin. Uses react-native-maps (Google on Android, Apple Maps on iOS). */
export function SiteMap({ center, boundary, pins = [], style, showsUserLocation, zoom = 0.01 }: SiteMapProps) {
  const c = useTheme().colors;
  return (
    <MapView
      style={style ?? { height: 220 }}
      initialRegion={{ latitude: center.lat, longitude: center.lng, latitudeDelta: zoom, longitudeDelta: zoom }}
      showsUserLocation={showsUserLocation}
      accessibilityLabel="map">
      {boundary && boundary.length > 2 ? (
        <Polygon coordinates={boundary.map(p => ({ latitude: p.lat, longitude: p.lng }))} strokeColor={c.primary} fillColor={`${c.primary}33`} strokeWidth={2} />
      ) : null}
      <Marker coordinate={{ latitude: center.lat, longitude: center.lng }} />
      {pins.map(p => <Marker key={p.id} coordinate={{ latitude: p.lat, longitude: p.lng }} title={p.title} pinColor="blue" />)}
    </MapView>
  );
}
