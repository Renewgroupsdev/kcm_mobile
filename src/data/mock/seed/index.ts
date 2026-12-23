import { MockDatabase } from '../db';
import { seedAttendance } from './attendance';
import { seedBilling } from './billing';
import { seedCore } from './core';
import { seedFleet } from './fleet';
import { seedForms } from './forms';
import { seedFunds, seedMovements } from './funds';
import { seedHr } from './hr';
import { seedInventory } from './inventory';
import { seedLifts } from './lifts';
import { seedMasters, seedNavigation, seedNotifications } from './meta';
import { seedTracking } from './tracking';
import { seedWork } from './work';

/** Seeds every collection. Called on first launch, schema change and "Reset DB". */
export function seedDatabase(db: MockDatabase): void {
  seedCore(db);
  seedFleet(db);
  seedWork(db);
  seedBilling(db);
  seedFunds(db);
  seedMovements(db);
  seedHr(db);
  seedAttendance(db);
  seedLifts(db);
  seedInventory(db);
  seedTracking(db);
  seedForms(db);
  seedMasters(db);
  seedNavigation(db);
  seedNotifications(db);
}

export { formLabelsEn } from './forms';
export * from './ids';
