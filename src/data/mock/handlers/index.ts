import { authRoutes } from './auth';
import { billingRoutes } from './billing';
import { financeRoutes } from './finance';
import { fundRoutes, gadarRoutes, movementRoutes } from './funds';
import { historyRoutes } from './history';
import { hrRoutes } from './hr';
import { inventoryRoutes } from './inventory';
import { inventoryExtraRoutes } from './inventoryExtras';
import { inventoryOpsRoutes } from './inventoryOps';
import { notificationRoutes } from './notifications';
import { alertRoutes } from './alerts';
import { trackingRoutes } from './tracking';
import { transferRoutes } from './transfers';
import { Route } from './types';
import { workRoutes } from './work';

/** Every mock endpoint. */
export const allRoutes: Route[] = [
  ...authRoutes, ...workRoutes, ...billingRoutes, ...fundRoutes, ...movementRoutes, ...gadarRoutes, ...historyRoutes, ...financeRoutes,
  ...hrRoutes, ...inventoryRoutes, ...inventoryOpsRoutes, ...inventoryExtraRoutes, ...transferRoutes, ...trackingRoutes, ...alertRoutes, ...notificationRoutes,
];

export * from './types';
