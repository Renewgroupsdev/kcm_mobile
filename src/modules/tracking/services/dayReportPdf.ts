import { formatDate, formatTime } from '@/core/utils/date';
import { DayHistory } from '@/domain/models/views';

const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export interface DayLabels { title: string; distance: string; engine: string; fuelUsed: string; perHour: string; extra: string; stops: string; alerts: string }

/** Printable day report for one vehicle. Labels are translated by the caller. */
export function dayReportHtml(d: DayHistory, vehicleName: string, l: DayLabels): string {
  const s = d.summary;
  const row = (k: string, v: string) => `<tr><td style="padding:3px 0">${esc(k)}</td><td style="text-align:right"><b>${esc(v)}</b></td></tr>`;
  return `<html><body style="font-family:sans-serif;font-size:13px;padding:16px">
    <div style="border-bottom:3px solid #0B3C5D;margin-bottom:12px"><h1 style="margin:0;color:#0B3C5D">KCM Enterprises</h1><div>${esc(l.title)}: ${esc(vehicleName)} · ${esc(formatDate(s.date))}</div></div>
    <table style="width:100%">${row(l.distance, `${s.distanceKm} km`)}${row(l.engine, `${s.engineHours} h`)}${row(l.fuelUsed, `${s.fuelUsed} L`)}${row(l.perHour, `${s.litresPerHour} L/h`)}${row(l.extra, `${d.extraHours} h`)}</table>
    <h3>${esc(l.stops)}</h3><ul>${d.stops.map(x => `<li>${esc(formatTime(x.at))} – ${esc(formatTime(x.until))} (${x.minutes} min)</li>`).join('') || '<li>-</li>'}</ul>
    <h3>${esc(l.alerts)}</h3><ul>${d.alerts.map(a => `<li>${esc(formatTime(a.at))} ${esc(a.type)} – ${esc(a.details)}</li>`).join('') || '<li>-</li>'}</ul></body></html>`;
}
