import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError, queryClient } from '@/core/api';
import { useAppNavigation } from '@/core/navigation';
import { hapticSuccess } from '@/core/services/camera';
import { useSessionStore } from '@/core/session';
import { toast } from '@/core/ui/toastStore';
import { formatDateTime, nowISO } from '@/core/utils/date';
import { useDecideFund, useFundRequest, useWorkflow } from '@/data/queries';
import { qk } from '@/data/queries/queryKeys';
import { applyDecision, canApprove, payeeMismatch, totalMismatch } from '@/domain/rules';
import { FundRequestView } from '@/domain/models/views';
import { DecisionAction } from '@/components/approval';

/** Request detail + decision. Total is recomputed on the client and blocks approval when it differs. */
export function useFundDetailViewModel(id: string) {
  const { t } = useTranslation();
  const nav = useAppNavigation();
  const user = useSessionStore(s => s.user);
  const q = useFundRequest(id);
  const wf = useWorkflow('FUND_REQUEST');
  const decide = useDecideFund();
  const [sheet, setSheet] = useState(false);
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});
  const r = q.data;

  const mismatch = useMemo(() => (r ? totalMismatch(r) : null), [r]);
  const mayApprove = !!r && !!user && canApprove(user, r);
  const waitingFor = r?.step ? t(wf.data?.stages.find(s => s.stage === r.step?.stage)?.labelKey ?? '') : undefined;
  const steps = useMemo(() => (r?.approvals ?? []).map(a => ({
    title: t(wf.data?.stages.find(s => s.stage === a.stage)?.labelKey ?? `approval.stage.${a.stage}`),
    who: a.byUserId ? undefined : t(`role.${a.roleRequired}`, { defaultValue: a.roleRequired }),
    at: a.at ? formatDateTime(a.at) : undefined, remark: a.remark,
    state: a.status === 'APPROVED' ? 'approved' as const : a.status === 'REJECTED' ? 'rejected' as const : a.status === 'PENDING' ? 'current' as const : 'pending' as const,
  })), [r, wf.data, t]);

  const submit = useCallback(async (action: DecisionAction, remark: string) => {
    if (!r || !user) {
      return;
    }
    const before = r;
    // Optimistic: move the request along locally, roll back when the server refuses.
    queryClient.setQueryData<FundRequestView>(qk.fund(id), cur => (cur ? { ...cur, ...applyDecision(cur, { action, userId: user.id, remark: remark || undefined, at: nowISO() }), canApprove: false } : cur));
    try {
      await decide.mutateAsync({ id, action, remark: remark || undefined });
      hapticSuccess();
      toast.success(t(action === 'APPROVE' ? 'approval.approved' : 'approval.rejected'));
      setSheet(false);
      nav.goBack();
    } catch (e) {
      queryClient.setQueryData(qk.fund(id), before);
      toast.error(t(e instanceof ApiError ? e.messageKey : 'error.unknown'));
    }
  }, [r, user, id, decide, t, nav]);

  return {
    r, workflow: wf.data, mismatch, mayApprove, canDecide: mayApprove && !mismatch, waitingFor, steps,
    payeeIssues: (r?.lines ?? []).map(payeeMismatch),
    revealed, toggleReveal: (i: number) => setRevealed(v => ({ ...v, [i]: !v[i] })),
    sheet, openSheet: () => setSheet(true), closeSheet: () => setSheet(false), submit, submitting: decide.isPending,
    loading: q.isLoading || wf.isLoading, error: q.isError, refetch: q.refetch, goBack: nav.goBack,
  };
}
