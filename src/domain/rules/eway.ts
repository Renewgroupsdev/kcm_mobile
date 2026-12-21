import { MovementProcess, Paise } from '@/domain/models';

export interface EwayConfig { minLimitPaise: Paise; machinerySpecialLimitPaise: Paise }

/**
 * Machinery movement process: > special limit -> SPECIAL (document check + MD approval),
 * > min limit -> NORMAL e-way bill, otherwise NONE.
 */
export function machineryProcess(valuePaise: Paise, cfg: EwayConfig): MovementProcess {
  if (valuePaise > cfg.machinerySpecialLimitPaise) {
    return 'SPECIAL';
  }
  return valuePaise > cfg.minLimitPaise ? 'NORMAL' : 'NONE';
}

/** Inventory transfer / sale / purchase return needs an e-way bill above the minimum limit. */
export function inventoryNeedsEway(valuePaise: Paise, cfg: Pick<EwayConfig, 'minLimitPaise'>): boolean {
  return valuePaise > cfg.minLimitPaise;
}
