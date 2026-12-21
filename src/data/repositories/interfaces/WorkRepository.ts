import { Photo, WorkLog } from '@/domain/models';
import { AssignmentDetail, AssignmentView } from '@/domain/models/views';

/** Result of a write that may be queued offline. */
export type WriteResult<T> = { queued: false; data: T } | { queued: true };

export interface StartWorkInput {
  /** Client-generated work-log id (lets END reference the log while START is still queued). */
  logId: string; assignmentId: string; photo: Photo; outsideSite?: boolean;
}
export interface EndWorkInput { logId: string; photo: Photo; remark?: string; outsideSite?: boolean }

export interface WorkRepository {
  /** My assignments for a date (ISO date, default today). */
  myAssignments(date?: string): Promise<AssignmentView[]>;
  assignment(id: string): Promise<AssignmentDetail>;
  /** Start photo gives the start time + GPS. Queued in the outbox when offline. */
  startWork(input: StartWorkInput): Promise<WriteResult<WorkLog>>;
  /** End photo gives the end time; server computes actual + overtime hours. Queued when offline. */
  endWork(input: EndWorkInput): Promise<WriteResult<WorkLog>>;
  logs(params: { vehicleId?: string; from?: string; to?: string }): Promise<WorkLog[]>;
}
