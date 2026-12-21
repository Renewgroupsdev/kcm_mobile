import { diffHours } from '@/core/utils/date';
import { EngineSpan } from '@/domain/models';

/** Engine hours = sum of ignition-on spans (2 decimals). */
export function engineHours(spans: EngineSpan[]): number {
  return Math.round(spans.reduce((s, sp) => s + diffHours(sp.on, sp.off), 0) * 100) / 100;
}
