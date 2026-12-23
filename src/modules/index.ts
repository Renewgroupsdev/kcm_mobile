import { registerAccountsScreens } from './accounts';
import { registerAuthScreens } from './auth';
import { registerCommonScreens } from './common';
import { registerDashboardScreens } from './dashboard';
import { registerFrontOfficeScreens } from './frontoffice';
import { registerInventoryScreens } from './inventory';
import { registerTrackingScreens } from './tracking';

/** Registers every screen once (called at app start). Safe to call repeatedly. */
export function registerAllScreens(): void {
  registerAuthScreens();
  registerCommonScreens();
  registerDashboardScreens();
  registerAccountsScreens();
  registerFrontOfficeScreens();
  registerInventoryScreens();
  registerTrackingScreens();
}
