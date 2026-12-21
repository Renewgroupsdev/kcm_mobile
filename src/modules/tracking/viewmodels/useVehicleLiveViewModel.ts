import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useIsFocused } from '@react-navigation/native';
import { navigateTo, SCREEN, useAppNavigation } from '@/core/navigation';
import { usePermission } from '@/core/permissions';
import { P } from '@/core/permissions/permissions';
import { printToPdf } from '@/core/services/files';
import { callNumber } from '@/core/services/phone';
import { shareFile } from '@/core/services/share';
import { toast } from '@/core/ui/toastStore';
import { istDate, nowISO, startOfDayIST } from '@/core/utils/date';
import { useLiveVehicle, useTrackingDay } from '@/data/queries';
import { dayReportHtml } from '../services/dayReportPdf';

/** tracking.vehicle.live - GPS, fuel and ignition cards for today + today's alerts. */
export function useVehicleLiveViewModel(id: string) {
  const nav = useAppNavigation();
  const focused = useIsFocused();
  const q = useLiveVehicle(id, focused);
  const v = q.data;
  return {
    v, loading: q.isLoading, error: q.isError, retry: q.refetch, goBack: nav.goBack, noDevice: v?.status === 'NO_DEVICE', dayStart: startOfDayIST(nowISO()),
    openDay: useCallback(() => navigateTo(SCREEN.vehicleDay, { id }), [id]),
    openHistory: useCallback(() => navigateTo(SCREEN.vehicleHistory, { id, tab: 'tracking' }), [id]),
    openAlert: useCallback((alertId: string) => navigateTo(SCREEN.alertDetail, { id: alertId }), []),
    call: useCallback(() => (v?.operatorPhone ? callNumber(v.operatorPhone) : Promise.resolve()), [v?.operatorPhone]),
  };
}

/** tracking.vehicle.day - any date (past days from summaries), route, stops, fuel graph, work photos, PDF. */
export function useVehicleDayViewModel(id: string) {
  const { t } = useTranslation();
  const nav = useAppNavigation();
  const [date, setDate] = useState<string>(nowISO());
  const live = useLiveVehicle(id, false);
  const q = useTrackingDay(id, date);
  const canSeeAmounts = usePermission(P.TRACKING_VIEW);
  const d = q.data;
  const route = useMemo(() => d?.summary.route ?? [], [d]);
  const series = useMemo(() => (d?.readings ?? []).map(r => ({ ts: r.ts, litres: r.fuelLitres })), [d]);
  const isToday = istDate(date) === istDate(nowISO());
  const share = useCallback(async () => {
    if (!d) { return; }
    try {
      const path = await printToPdf(dayReportHtml(d, live.data?.name ?? id, {
        title: t('track.day.title'), distance: t('track.day.distance'), engine: t('track.day.engineHours'), fuelUsed: t('track.day.fuelUsed'), perHour: t('track.day.perHour'), extra: t('track.day.extra'), stops: t('track.day.stops'), alerts: t('track.alerts.title'),
      }), `day-${live.data?.name ?? id}-${istDate(date)}`);
      await shareFile(path, 'application/pdf', t('track.day.title'));
    } catch {
      toast.error(t('error.unknown'));
    }
  }, [d, live.data?.name, id, date, t]);
  return {
    d, vehicle: live.data, date, setDate, isToday, route, series, loading: q.isLoading, noData: q.isError, retry: q.refetch, goBack: nav.goBack, share, canSeeAmounts,
    stopPins: (d?.stops ?? []).map((s, i) => ({ id: `s${i}`, lat: s.lat, lng: s.lng, label: `${s.minutes} min` })),
  };
}
