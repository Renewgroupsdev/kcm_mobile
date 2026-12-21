import { nowISO } from '@/core/utils/date';

let offsetMs = 0;

/** "Now" for tracking: the real clock plus the simulator's offset (0 unless live mode advanced it). */
export const simNow = (): string => new Date(Date.parse(nowISO()) + offsetMs).toISOString();
export const advanceClock = (ms: number): void => { offsetMs += ms; };
/** Jump the simulated clock to an absolute instant (Dev Menu). */
export const setSimTime = (iso: string): void => { offsetMs = Date.parse(iso) - Date.parse(nowISO()); };
export const resetClock = (): void => { offsetMs = 0; };
