import { EP } from '@/core/api/endpoints';
import type { OutboxItem } from '@/core/api/outbox';
import { WorkLog } from '@/domain/models';
import { AssignmentView } from '@/domain/models/views';

export type WorkCard = AssignmentView & { pending: boolean };

/**
 * Merges queued (offline) START / END writes into the server view, so a card keeps showing
 * STARTED / COMPLETED and "Pending sync" even after the app was killed and reopened.
 */
export function overlayPending(assignments: AssignmentView[], outbox: OutboxItem[]): WorkCard[] {
  return assignments.map(a => {
    let card: WorkCard = { ...a, pending: false };
    const start = outbox.find(o => o.path === EP.workStart && (o.body as { assignmentId?: string })?.assignmentId === a.id);
    if (start) {
      card.pending = true; // still queued, whatever the cached status says
    }
    if (start && a.status === 'ASSIGNED') {
      const b = start.body as { id: string; photo: WorkLog['startPhoto'] };
      card = {
        ...card, status: 'STARTED', pending: true,
        log: { id: b.id, assignmentId: a.id, employeeId: a.employeeId, vehicleId: a.vehicleId, siteId: a.siteId, startPhoto: b.photo, startTime: b.photo.capturedAt },
      };
    }
    const logId = card.log?.id;
    const end = logId ? outbox.find(o => o.path === EP.workEnd(logId)) : undefined;
    if (end) {
      card.pending = true;
    }
    if (end && card.status !== 'COMPLETED') {
      const b = end.body as { photo: WorkLog['startPhoto']; remark?: string };
      card = { ...card, status: 'COMPLETED', pending: true, log: card.log ? { ...card.log, endPhoto: b.photo, endTime: b.photo.capturedAt, remark: b.remark } : card.log };
    }
    return card;
  });
}
