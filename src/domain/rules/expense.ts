import dayjs from 'dayjs';
import { Paise } from '../models/common';

export interface ExpenseRuleConfig { monthlyLimitPaise: Paise; mode: 'LIMIT' | 'ALLOWANCE'; noBillCategories: string[]; noBillBelowPaise: Paise; billMandatory: boolean; monthCloseDay: number }

/** Optional unless `billMandatory`; then required unless the category is allowed without a bill below a small amount (e.g. food < ₹200). */
export const billRequired = (cfg: Pick<ExpenseRuleConfig, 'noBillCategories' | 'noBillBelowPaise' | 'billMandatory'>, category: string, amount: Paise): boolean =>
  cfg.billMandatory && !(cfg.noBillCategories.includes(category) && amount < cfg.noBillBelowPaise);

/** Dates are IST calendar days (YYYY-MM-DD). */
export const isFutureDate = (date: string, today: string): boolean => date > today;

/** Entries of month M are locked once the close day of month M+1 has passed. */
export function isPeriodClosed(date: string, today: string, closeDay: number): boolean {
  const t = dayjs(today);
  const lockedBefore = t.date() > closeDay ? t.startOf('month') : t.subtract(1, 'month').startOf('month');
  return dayjs(date).isBefore(lockedBefore);
}

/** Warning only (never blocks): true when adding `amount` pushes this month past the limit in LIMIT mode. */
export const crossesLimit = (cfg: Pick<ExpenseRuleConfig, 'monthlyLimitPaise' | 'mode'>, monthSpent: Paise, amount: Paise): boolean =>
  cfg.mode === 'LIMIT' && monthSpent <= cfg.monthlyLimitPaise && monthSpent + amount > cfg.monthlyLimitPaise;

/** 0..1+ share of the limit used (>1 = over). */
export const limitUsage = (monthSpent: Paise, limit: Paise): number => (limit > 0 ? monthSpent / limit : 0);

/** Progress bar colour: amber above 80 %, red above 100 %. */
export const limitTone = (usage: number): 'ok' | 'warn' | 'over' => (usage > 1 ? 'over' : usage > 0.8 ? 'warn' : 'ok');
