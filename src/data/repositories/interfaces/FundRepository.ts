import { WorkflowDefinition } from '@/domain/models';
import { ApprovalItem, ApprovalKind, ApprovalSegment, FundRequestView } from '@/domain/models/views';

export interface FundRepository {
  /** Requests waiting for MY approval stage. */
  inbox(): Promise<FundRequestView[]>;
  /** Generic approval inbox for any entity type. */
  approvals(segment: ApprovalSegment, type?: ApprovalKind): Promise<ApprovalItem[]>;
  workflow(id: string): Promise<WorkflowDefinition>;
  get(id: string): Promise<FundRequestView>;
  decide(id: string, action: 'APPROVE' | 'REJECT', remark?: string): Promise<FundRequestView>;
}
