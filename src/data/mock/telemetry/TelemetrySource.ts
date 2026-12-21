import { TrackingAlert } from '@/domain/models';

export interface TelemetryAlertEvent { alert: TrackingAlert; vehicleName: string; siteName?: string }

/** Where readings and alerts come from. The mock simulator implements it; the real backend replaces it later. */
export interface TelemetrySource {
  start(): void;
  stop(): void;
  /** One step: advance the clock, append readings (insert only), detect alerts. @returns alerts created in this step. */
  tick(): TelemetryAlertEvent[];
  /** Called for every new alert (local notification). */
  onAlert(cb: (e: TelemetryAlertEvent) => void): () => void;
}
