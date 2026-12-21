import { api, EP } from '@/core/api';
import { Gadar, Photo, WorkflowDefinition } from '@/domain/models';
import { ApprovalItem, ApprovalKind, ApprovalSegment, FundRequestView, GadarErectionView, GadarSummary, MovementView } from '@/domain/models/views';
import { cleanQuery } from '@/data/mappers';
import { FundRepository, GadarInput, GadarRepository, MovementRepository } from '../interfaces';

export class ApiFundRepository implements FundRepository {
  inbox() { return api.get<FundRequestView[]>(EP.approvalsInbox); }
  approvals(segment: ApprovalSegment, type?: ApprovalKind) { return api.get<ApprovalItem[]>(EP.approvals, cleanQuery({ segment, type })); }
  workflow(id: string) { return api.get<WorkflowDefinition>(EP.workflow(id)); }
  get(id: string) { return api.get<FundRequestView>(EP.fundRequest(id)); }
  decide(id: string, action: 'APPROVE' | 'REJECT', remark?: string) {
    return api.post<FundRequestView>(EP.fundDecision(id), { action, remark });
  }
}

export class ApiMovementRepository implements MovementRepository {
  list(process?: 'NORMAL' | 'SPECIAL') { return api.get<MovementView[]>(EP.movements, cleanQuery({ process })); }
  get(id: string) { return api.get<MovementView>(EP.movement(id)); }
  decide(id: string, action: 'APPROVE' | 'REJECT', remark?: string) {
    return api.post<MovementView>(EP.movementDecision(id), { action, remark });
  }
  confirmArrival(id: string, photo: Photo, reason?: string) { return api.post<MovementView>(EP.movementArrival(id), { photo, reason }); }
}

export class ApiGadarRepository implements GadarRepository {
  gadars() { return api.get<Gadar[]>(EP.gadars); }
  erections() { return api.get<GadarErectionView[]>(EP.gadarErections); }
  summary() { return api.get<GadarSummary>(EP.gadarSummary); }
  updateErection(id: string, input: GadarInput) { return api.put<GadarErectionView>(EP.gadarErection(id), input); }
  addErection(input: GadarInput) { return api.post<GadarErectionView>(EP.gadarErections, input); }
}
