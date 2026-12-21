import { GeoPoint, ID, ISODate } from './common';

export interface Company { id: ID; name: string; gstin: string; address: string }
export interface Branch { id: ID; companyId: ID; name: string; location: GeoPoint }
export type StoreType = 'MAIN_STORE' | 'BRANCH' | 'SITE_STORE';
export interface Store { id: ID; name: string; type: StoreType; siteId?: ID; location: GeoPoint }
export type SiteStatus = 'RUNNING' | 'COMPLETED';
export interface ProjectSite {
  id: ID; name: string; address: string; customerId: ID; boundary: GeoPoint[]; center: GeoPoint;
  status: SiteStatus; startDate: ISODate; endDate?: ISODate;
}
