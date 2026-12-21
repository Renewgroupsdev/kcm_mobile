import { Photo } from '@/domain/models';
import { MovementView } from '@/domain/models/views';

export interface MovementRepository {
  list(process?: 'NORMAL' | 'SPECIAL'): Promise<MovementView[]>;
  get(id: string): Promise<MovementView>;
  /** MD decision for SPECIAL movements. */
  decide(id: string, action: 'APPROVE' | 'REJECT', remark?: string): Promise<MovementView>;
  /** Site in-charge confirms arrival with a live photo; a reason is needed when the photo is outside the destination boundary. */
  confirmArrival(id: string, photo: Photo, reason?: string): Promise<MovementView>;
}
