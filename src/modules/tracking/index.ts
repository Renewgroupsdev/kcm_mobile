import { registry, SCREEN } from '@/core/navigation';
import { P } from '@/core/permissions/permissions';
import { AlertReasonScreen } from './screens/AlertScreens';
import { AlertDetailScreen, AlertsRootScreen } from './screens/AlertListScreens';
import { DieselEntryScreen } from './screens/DieselEntryScreen';
import { FleetScreen } from './screens/FleetScreen';
import { SiteDirectionsScreen } from './screens/SiteDirectionsScreen';
import { VehicleDayScreen } from './screens/VehicleDayScreen';
import { VehicleLiveScreen } from './screens/VehicleLiveScreen';

export * from './screens/AlertScreens';
export * from './screens/DieselEntryScreen';
export * from './screens/SiteDirectionsScreen';
export * from './screens/FleetScreen';
export * from './screens/VehicleLiveScreen';
export * from './screens/VehicleDayScreen';
export * from './screens/AlertListScreens';

/** Tracking screens: fleet map, live vehicle, day history, alerts (office) + operator tasks (Module A1). */
export function registerTrackingScreens(): void {
  registry.registerMany([
    // --- Module V1: vehicle tracking ---
    { id: SCREEN.fleet, component: FleetScreen, titleKey: 'nav.fleet', icon: 'map-marker-radius', permissions: [P.TRACKING_VIEW], module: 'tracking', headerShown: false },
    { id: SCREEN.vehicleLive, component: VehicleLiveScreen, titleKey: 'track.live', icon: 'crosshairs-gps', permissions: [P.TRACKING_VIEW], module: 'tracking', headerShown: false },
    { id: SCREEN.vehicleDay, component: VehicleDayScreen, titleKey: 'track.day.title', icon: 'calendar', permissions: [P.TRACKING_VIEW], module: 'tracking', headerShown: false },
    { id: SCREEN.alertDetail, component: AlertDetailScreen, titleKey: 'track.alert.title', icon: 'bell-alert', permissions: [P.ALERT_VIEW, P.ALERT_REASON], module: 'tracking', headerShown: false },
    // --- Module A1: operator tasks ---
    { id: SCREEN.alerts, component: AlertsRootScreen, titleKey: 'nav.alerts', icon: 'bell-alert', permissions: [P.ALERT_VIEW, P.ALERT_REASON], module: 'tracking', headerShown: false },
    { id: SCREEN.alertReason, component: AlertReasonScreen, titleKey: 'alertReason.title', icon: 'bell-alert', permissions: [P.ALERT_VIEW, P.ALERT_REASON], module: 'tracking', headerShown: false },
    { id: SCREEN.dieselEntry, component: DieselEntryScreen, titleKey: 'nav.dieselEntry', icon: 'gas-station', permissions: [P.DIESEL_ENTRY], module: 'tracking', headerShown: false },
    { id: SCREEN.siteDirections, component: SiteDirectionsScreen, titleKey: 'directions.title', icon: 'directions', permissions: [P.WORKLOG_CREATE], module: 'tracking', headerShown: false },
  ]);
}
