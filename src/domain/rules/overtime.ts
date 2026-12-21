import { diffHours } from '@/core/utils/date';
import { ISODate, Paise } from '@/domain/models';

export interface OvertimeConfig { divisorDays: number; divisorHours: number }

/** Actual worked hours from the two photo timestamps (2 decimals). */
export function calcActualHours(startISO: ISODate, endISO: ISODate): number {
  return Math.max(0, diffHours(startISO, endISO));
}

/** Overtime = actual - allocated, never negative. */
export function calcOvertimeHours(actualHours: number, allocatedHours: number): number {
  return Math.max(0, Math.round((actualHours - allocatedHours) * 100) / 100);
}

/**
 * Overtime charge = monthly rate / divisorDays / divisorHours x overtime hours (formula to be confirmed
 * by client, so divisors come from AppConfig). Floored to whole paise.
 * @example calcOvertimeCharge(30000000, 10, {divisorDays:26, divisorHours:21}) // 549450
 */
export function calcOvertimeCharge(monthlyRatePaise: Paise, overtimeHours: number, cfg: OvertimeConfig): Paise {
  return Math.floor((monthlyRatePaise / cfg.divisorDays / cfg.divisorHours) * overtimeHours);
}
