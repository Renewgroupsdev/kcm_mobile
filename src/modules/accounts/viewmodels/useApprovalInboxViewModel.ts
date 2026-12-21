import { useCallback, useMemo, useState } from 'react';
import { navigateTo, SCREEN } from '@/core/navigation';
import { P } from '@/core/permissions/permissions';
import { usePermission } from '@/core/permissions';
import { nowISO } from '@/core/utils/date';
import { useApprovals } from '@/data/queries';
import { ApprovalItem, ApprovalKind, ApprovalSegment } from '@/domain/models/views';
import { waitingDays } from '@/domain/rules';

/** Where each approval type opens (add a row when a new type joins the engine). */
const DETAIL: Record<ApprovalKind, string> = {
  FUND: SCREEN.fundDetail, MACHINERY: SCREEN.movementDetail, PURCHASE: SCREEN.prDetail, TRANSFER: SCREEN.transferDetail,
};

/** Approval inbox: Pending (my stage) | Decided by me | All (MD). Type chips only for types the user can act on. */
export function useApprovalInboxViewModel(only?: ApprovalKind[]) {
  const [segment, setSegment] = useState<ApprovalSegment>('PENDING');
  const [type, setType] = useState<ApprovalKind | undefined>();
  const q = useApprovals(segment, type);
  const rows = useMemo(() => (only ? (q.data ?? []).filter(i => only.includes(i.kind)) : q.data ?? []), [q.data, only]);
  const isMd = usePermission(P.FUND_STAGE4);
  const fund = usePermission(P.FUND_VIEW);
  const mach = usePermission(P.MOVEMENT_APPROVE);
  const purchase = usePermission(P.PURCHASE_APPROVE);
  const transfer = usePermission(P.TRANSFER_APPROVE);

  const types = useMemo(() => ([['FUND', fund], ['MACHINERY', mach], ['PURCHASE', purchase], ['TRANSFER', transfer]] as [ApprovalKind, boolean][]).filter(x => x[1] && (!only || only.includes(x[0]))).map(x => x[0]), [only, fund, mach, purchase, transfer]);
  const segments = useMemo<ApprovalSegment[]>(() => (isMd ? ['PENDING', 'DECIDED', 'ALL'] : ['PENDING', 'DECIDED']), [isMd]);
  const now = nowISO();
  const items = useMemo(() => rows.map(i => ({ ...i, waitingDays: waitingDays(i.waitingSince, now) })), [rows, now]);

  return {
    items, segment, setSegment, type, setType, types, segments, showTypeChips: types.length > 1,
    loading: q.isLoading, error: q.isError, refreshing: q.isRefetching, refetch: q.refetch,
    open: useCallback((i: ApprovalItem) => navigateTo(DETAIL[i.kind], { id: i.id }), []),
  };
}
