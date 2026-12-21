import { Gadar, Photo } from '@/domain/models';
import { GadarErectionView, GadarSummary } from '@/domain/models/views';

export interface GadarInput { date: string; siteId: string; vehicleId: string; gadarCount: number; totalDays: number; totalTons: number; remark?: string; photo?: Photo }

export interface GadarRepository {
  gadars(): Promise<Gadar[]>;
  erections(): Promise<GadarErectionView[]>;
  summary(): Promise<GadarSummary>;
  addErection(input: GadarInput): Promise<GadarErectionView>;
  /** Same-day edit by the creator. */
  updateErection(id: string, input: GadarInput): Promise<GadarErectionView>;
}
