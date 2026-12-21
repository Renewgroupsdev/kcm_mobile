import { Customer } from '@/domain/models';
import { CustomerHistory, VehicleHistory, VehicleListItem } from '@/domain/models/views';
import { SiteWorkLogRow, VehicleSearchItem } from '@/domain/models/history';

export interface VehicleFilters { search?: string; type?: string; status?: string; siteId?: string; customerId?: string }
export type VehicleTabName = 'overview' | 'sites' | 'service' | 'expenses' | 'tracking';
export type CustomerTabName = 'summary' | 'sites' | 'vehicles' | 'bills' | 'calls';
export interface TabParams { from?: string; to?: string; month?: string; page?: number; customerId?: string; siteId?: string }

export interface HistoryRepository {
  searchVehicles(search?: string): Promise<VehicleListItem[]>;
  vehicleHistory(id: string): Promise<VehicleHistory>;
  searchCustomers(search?: string): Promise<Customer[]>;
  customerHistory(id: string): Promise<CustomerHistory>;
  /** Vehicle search with filters (type, status, site, customer). */
  vehicles(filters: VehicleFilters): Promise<VehicleSearchItem[]>;
  /** One history tab (each tab is its own request, fetched when opened). */
  vehicleTab<T>(id: string, tab: VehicleTabName, params?: TabParams): Promise<T>;
  siteLogs(vehicleId: string, siteId: string): Promise<SiteWorkLogRow[]>;
  customerTab<T>(id: string, tab: CustomerTabName): Promise<T>;
  customers(search?: string): Promise<import('@/domain/models/history').CustomerSearchItem[]>;
}
