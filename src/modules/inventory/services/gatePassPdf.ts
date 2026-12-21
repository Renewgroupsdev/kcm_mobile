import { formatDateTime } from '@/core/utils/date';
import { formatINR } from '@/core/utils/money';
import { GatePassView } from '@/domain/models/views';

const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export interface GatePassLabels { title: string; validUntil: string; from: string; to: string; item: string; hsn: string; qty: string; value: string; transporter: string; vehicle: string; eway: string; returnable: string; nonReturnable: string; expired: string }

/** Printable gate pass. Labels are translated by the caller. */
export function gatePassHtml(g: GatePassView, l: GatePassLabels, showValue: boolean): string {
  const rows = g.transfer.lines.map(x => `<tr><td>${esc(x.itemName)}</td><td>${esc(x.hsn)}</td><td style="text-align:right">${x.qty} ${esc(x.unit)}</td>${showValue ? `<td style="text-align:right">${esc(formatINR(x.qty * x.rate))}</td>` : ''}</tr>`).join('');
  return `<html><body style="font-family:sans-serif;font-size:13px;padding:16px">
    <div style="border-bottom:3px solid #0B3C5D;padding-bottom:8px;margin-bottom:12px"><h1 style="margin:0;color:#0B3C5D">KCM Enterprises</h1><div style="color:#666">${esc(l.title)}</div></div>
    ${g.expired ? `<h2 style="color:#999;border:2px solid #999;display:inline-block;padding:4px 10px">${esc(l.expired)}</h2>` : ''}
    <h2>${esc(g.number)} · ${esc(g.transfer.returnable ? l.returnable : l.nonReturnable)}</h2>
    <p>${esc(formatDateTime(g.issuedAt))} → ${esc(l.validUntil)}: <b>${esc(formatDateTime(g.validUntil))}</b></p>
    <p>${esc(l.from)}: <b>${esc(g.transfer.fromStoreName)}</b> &nbsp; ${esc(l.to)}: <b>${esc(g.transfer.toStoreName)}</b></p>
    <table style="width:100%;border-collapse:collapse" border="1" cellpadding="4"><tr><th>${esc(l.item)}</th><th>${esc(l.hsn)}</th><th>${esc(l.qty)}</th>${showValue ? `<th>${esc(l.value)}</th>` : ''}</tr>${rows}</table>
    <p>${esc(l.transporter)}: ${esc(g.transfer.transporter ?? '-')} &nbsp; ${esc(l.vehicle)}: ${esc(g.transfer.vehicleNo ?? '-')}</p>
    <p>${esc(l.eway)}: ${esc(g.ewayBillNo ?? '-')}</p>
    <p style="color:#666">Gate pass ID: ${esc(g.id)}</p></body></html>`;
}
