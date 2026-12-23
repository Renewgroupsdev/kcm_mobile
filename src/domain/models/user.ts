import { ID } from './common';

export const ROLES = [
  'MD', 'CHIEF_ACCOUNTANT', 'ACCOUNTANT', 'SITE_INCHARGE', 'STOREKEEPER',
  'STORES_APPROVER', 'PURCHASE_APPROVER', 'OPERATOR', 'DRIVER', 'EMPLOYEE', 'FRONT_OFFICE',
] as const;
export type Role = (typeof ROLES)[number];
export type Language = 'en' | 'ta' | 'hi' | 'bn';
export type ScopeList = '*' | ID[];

export interface UserScope { siteIds: ScopeList; storeIds: ScopeList; vehicleIds: ScopeList }

export interface User {
  id: ID; name: string; phone: string; roles: Role[]; permissions: string[]; scope: UserScope;
  language: Language; employeeId: ID;
}
/** Login credentials (kept apart from User so they never travel to the app). */
export interface Account { id: ID; phone: string; password: string }
