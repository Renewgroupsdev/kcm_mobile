import { ApprovalStep, Decision, FundLine, FundRequest, Paise, Role, User } from '@/domain/models';

/** Total is ALWAYS recalculated from lines (fixes the ₹1,30,881 vs ₹1,12,250 error). */
export function recalcTotal(lines: Pick<FundLine, 'amount'>[]): Paise {
  return lines.reduce((s, l) => s + l.amount, 0);
}

/** Builds the sequential approval chain; stage 1 is PENDING, the rest WAITING. */
export function buildApprovals(workflow: { stage: number; role: Role }[]): ApprovalStep[] {
  return workflow.map((w, i) => ({ stage: w.stage, roleRequired: w.role, status: i === 0 ? 'PENDING' : 'WAITING' }));
}

/** The step waiting for a decision now (undefined if finished/rejected). */
export function currentStep(req: FundRequest): ApprovalStep | undefined {
  return req.status === 'PENDING' ? req.approvals.find(a => a.status === 'PENDING') : undefined;
}

/** Next stage number, or undefined at the last stage. */
export function nextStage(req: FundRequest): number | undefined {
  const later = req.approvals.find(a => a.stage > req.currentStage);
  return later?.stage;
}

/** User may decide when it is their stage and they hold the stage permission. */
export function canApprove(user: Pick<User, 'permissions' | 'roles'>, req: FundRequest): boolean {
  const step = currentStep(req);
  return !!step && user.permissions.includes(`fund.approve.stage${step.stage}`) && user.roles.includes(step.roleRequired);
}

export function isFullyApproved(req: FundRequest): boolean {
  return req.approvals.length > 0 && req.approvals.every(a => a.status === 'APPROVED');
}

/**
 * Applies an approve/reject decision. Approve moves to the next stage (or APPROVED after the last).
 * Reject stops the chain: status REJECTED, returned to requester for correction.
 * @throws Error when there is no pending step.
 */
export function applyDecision(req: FundRequest, d: Decision): FundRequest {
  const step = currentStep(req);
  if (!step) {
    throw new Error('NO_PENDING_STEP');
  }
  const approvals = req.approvals.map(a =>
    a.stage === step.stage ? { ...a, status: d.action === 'APPROVE' ? ('APPROVED' as const) : ('REJECTED' as const), byUserId: d.userId, at: d.at, remark: d.remark } : a,
  );
  if (d.action === 'REJECT') {
    return { ...req, approvals, status: 'REJECTED' };
  }
  const next = nextStage(req);
  if (next === undefined) {
    return { ...req, approvals, status: 'APPROVED' };
  }
  return {
    ...req,
    currentStage: next,
    approvals: approvals.map(a => (a.stage === next ? { ...a, status: 'PENDING' as const } : a)),
  };
}
