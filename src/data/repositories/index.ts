import * as I from './impl';
import * as T from './interfaces';

export interface Repositories {
  auth: T.AuthRepository; config: T.ConfigRepository; work: T.WorkRepository; billing: T.BillingRepository; fund: T.FundRepository;
  movement: T.MovementRepository; gadar: T.GadarRepository; history: T.HistoryRepository; finance: T.FinanceRepository; hr: T.HrRepository;
  inventory: T.InventoryRepository; transfer: T.TransferRepository; tracking: T.TrackingRepository; frontOffice: T.FrontOfficeRepository; notification: T.NotificationRepository;
}

/**
 * Single repository container. Impls talk to `api`, whose adapter (mock or http) is chosen by ENV.USE_MOCK_API,
 * so ViewModels never change when the real backend arrives.
 */
export const repositories: Repositories = {
  auth: new I.ApiAuthRepository(), config: new I.ApiConfigRepository(), work: new I.ApiWorkRepository(), billing: new I.ApiBillingRepository(),
  fund: new I.ApiFundRepository(), movement: new I.ApiMovementRepository(), gadar: new I.ApiGadarRepository(), history: new I.ApiHistoryRepository(),
  finance: new I.ApiFinanceRepository(), hr: new I.ApiHrRepository(), inventory: new I.ApiInventoryRepository(), transfer: new I.ApiTransferRepository(),
  tracking: new I.ApiTrackingRepository(), frontOffice: new I.ApiFrontOfficeRepository(), notification: new I.ApiNotificationRepository(),
};

export * from './interfaces';
