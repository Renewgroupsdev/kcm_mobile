import { WorkflowDefinition } from '@/domain/models';
import { P } from '@/core/permissions/permissions';

const rem: WorkflowDefinition['remarkRequiredOn'] = ['REJECT'];

/** Approval workflows. Edit here (then Reset DB): the generic approval UI follows this config. */
export const workflowDefs: WorkflowDefinition[] = [
  {
    id: 'FUND_REQUEST', rejectBehaviour: 'RETURN_TO_REQUESTER', remarkRequiredOn: rem,
    stages: [
      { stage: 1, role: 'STORES_APPROVER', permission: P.FUND_STAGE1, labelKey: 'approval.stage.stores' },
      { stage: 2, role: 'PURCHASE_APPROVER', permission: P.FUND_STAGE2, labelKey: 'approval.stage.purchaseStores' },
      { stage: 3, role: 'CHIEF_ACCOUNTANT', permission: P.FUND_STAGE3, labelKey: 'approval.stage.chiefAccountant' },
      { stage: 4, role: 'MD', permission: P.FUND_STAGE4, labelKey: 'approval.stage.md' },
    ],
  },
  { id: 'MACHINERY_SPECIAL', rejectBehaviour: 'CLOSE', remarkRequiredOn: rem, stages: [{ stage: 1, role: 'MD', permission: P.MOVEMENT_APPROVE, labelKey: 'approval.stage.md' }] },
  { id: 'PURCHASE_REQUEST', rejectBehaviour: 'RETURN_TO_REQUESTER', remarkRequiredOn: rem, stages: [{ stage: 1, role: 'PURCHASE_APPROVER', permission: P.PURCHASE_APPROVE, labelKey: 'approval.stage.purchaseStores' }] },
  { id: 'STOCK_TRANSFER', rejectBehaviour: 'RETURN_TO_REQUESTER', remarkRequiredOn: rem, stages: [{ stage: 1, role: 'STORES_APPROVER', permission: P.TRANSFER_APPROVE, labelKey: 'approval.stage.stores' }] },
  {
    id: 'PURCHASE_ORDER', rejectBehaviour: 'RETURN_TO_REQUESTER', remarkRequiredOn: rem,
    stages: [
      { stage: 1, role: 'PURCHASE_APPROVER', permission: P.PURCHASE_APPROVE, labelKey: 'approval.stage.purchaseStores' },
      { stage: 2, role: 'MD', permission: P.FUND_STAGE4, labelKey: 'approval.stage.md' },
    ],
  },
];
