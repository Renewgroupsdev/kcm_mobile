import { formatDate } from '@/core/utils/date';
import { formatINR } from '@/core/utils/money';
import { PayslipDetail, VehicleDocView } from '@/domain/models/views';
import { esc } from './periods';

const HEAD = '<div style="border-bottom:3px solid #0B3C5D;padding-bottom:8px;margin-bottom:12px"><h1 style="margin:0;color:#0B3C5D">KCM Enterprises</h1><div style="color:#666">Sriperumbudur, Tamil Nadu</div></div>';
const wrap = (body: string): string => `<html><body style="font-family:sans-serif;font-size:13px;padding:16px">${HEAD}${body}</body></html>`;

/** Simple branded payslip (labels already translated by the caller). */
export function payslipHtml(p: PayslipDetail, label: { title: string; employee: string; month: string; attendance: string; earnings: string; deductions: string; net: string; increment: string }): string {
  const row = (l: string, v: string) => `<tr><td style="padding:4px 0">${esc(l)}</td><td style="text-align:right">${esc(v)}</td></tr>`;
  const earn = p.lines.filter(l => l.kind === 'EARNING').map(l => row(l.label, formatINR(l.amount))).join('');
  const ded = p.lines.filter(l => l.kind === 'DEDUCTION').map(l => row(l.label, formatINR(l.amount))).join('');
  return wrap(`<h2>${esc(label.title)} – ${esc(p.month)}</h2>
    <p>${esc(label.employee)}: <b>${esc(p.employee?.name ?? '')}</b> (${esc(p.employee?.designation ?? '')})</p>
    ${p.attendanceDays !== undefined ? `<p>${esc(label.attendance)}: ${p.attendanceDays}/${p.workingDays ?? ''}</p>` : ''}
    <h3>${esc(label.earnings)}</h3><table style="width:100%">${earn}</table>
    ${p.increment ? `<p>${esc(label.increment)}: ${esc(formatINR(p.increment))}</p>` : ''}
    <h3>${esc(label.deductions)}</h3><table style="width:100%">${ded || row('-', '-')}</table>
    <h2 style="border-top:2px solid #333;padding-top:8px">${esc(label.net)}: ${esc(formatINR(p.net))}</h2>`);
}

/** Vehicle document sheet (the real certificate PDF comes from the server in production). */
export function vehicleDocHtml(d: VehicleDocView, typeLabel: string): string {
  return wrap(`<h2>${esc(typeLabel)}</h2><p>${esc(d.vehicleName)} ${esc(d.regNo ?? '')}</p>
    <p>${esc(formatDate(d.issueDate))} – ${esc(formatDate(d.expiryDate))}</p>`);
}
